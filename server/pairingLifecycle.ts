import { createHash, randomBytes } from "node:crypto";

export const DEFAULT_CODE_TTL_MS = 60_000;
export const DEFAULT_UNDEPLOYED_SESSION_TTL_MS = 30 * 60_000;

export type PairingState =
  | "code_generated"
  | "linked"
  | "session_saved"
  | "deployed"
  | "disconnected"
  | "expired";

export type PairingRecord = {
  requestId: string;
  phoneFingerprint: string;
  phoneLast4: string;
  pairingCode: string;
  state: PairingState;
  createdAt: number;
  codeExpiresAt: number;
  linkedAt?: number;
  sessionId?: string;
  sessionCreatedAt?: number;
  deployedAt?: number;
  botOnline: boolean;
};

export type PairingLifecycleOptions = {
  now?: () => number;
  codeTtlMs?: number;
  undeployedSessionTtlMs?: number;
  createId?: () => string;
  createCode?: () => string;
  createSessionId?: () => string;
};

const normalizePhone = (phoneNumber: string) => phoneNumber.replace(/\D/g, "");
const fingerprintPhone = (normalizedPhone: string) => createHash("sha256").update(normalizedPhone).digest("hex").slice(0, 16);
const last4 = (normalizedPhone: string) => normalizedPhone.slice(-4);
const randomId = () => randomBytes(12).toString("hex");
const randomCode = () => randomBytes(4).toString("hex").toUpperCase().slice(0, 8);
const randomSessionId = () => randomBytes(18).toString("base64url");

/**
 * In-memory lifecycle rules for one pairing worker instance.
 * Production deployments should persist the same state transitions in PostgreSQL/Redis.
 */
export class PairingLifecycleStore {
  private readonly records = new Map<string, PairingRecord>();
  private readonly now: () => number;
  private readonly codeTtlMs: number;
  private readonly undeployedSessionTtlMs: number;
  private readonly createId: () => string;
  private readonly createCode: () => string;
  private readonly createSessionId: () => string;

  constructor(options: PairingLifecycleOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.codeTtlMs = options.codeTtlMs ?? DEFAULT_CODE_TTL_MS;
    this.undeployedSessionTtlMs = options.undeployedSessionTtlMs ?? DEFAULT_UNDEPLOYED_SESSION_TTL_MS;
    this.createId = options.createId ?? randomId;
    this.createCode = options.createCode ?? randomCode;
    this.createSessionId = options.createSessionId ?? randomSessionId;
  }

  requestPairing(phoneNumber: string): PairingRecord {
    const normalizedPhone = normalizePhone(phoneNumber);
    if (normalizedPhone.length < 9 || normalizedPhone.length > 15) {
      throw new Error("Phone number must contain 9 to 15 digits");
    }

    this.sweepExpired();
    const fingerprint = fingerprintPhone(normalizedPhone);

    // A fresh request resets every old session for this number unless that bot is
    // currently online. This lets an offline/logout state recover cleanly while
    // allowing a second bot to coexist with an already-live bot.
    for (const [requestId, record] of this.records) {
      if (record.phoneFingerprint === fingerprint && !record.botOnline) {
        this.records.delete(requestId);
      }
    }

    const createdAt = this.now();
    const record: PairingRecord = {
      requestId: this.createId(),
      phoneFingerprint: fingerprint,
      phoneLast4: last4(normalizedPhone),
      pairingCode: this.createCode(),
      state: "code_generated",
      createdAt,
      codeExpiresAt: createdAt + this.codeTtlMs,
      botOnline: false,
    };
    this.records.set(record.requestId, record);
    return { ...record };
  }

  markLinked(requestId: string): PairingRecord {
    const record = this.require(requestId);
    this.assertCodeUsable(record);
    record.state = "linked";
    record.linkedAt = this.now();
    return { ...record };
  }

  createSession(requestId: string): PairingRecord {
    const record = this.require(requestId);
    if (record.state !== "linked") throw new Error("Pairing request must be linked before a session is created");
    record.sessionId = `CODEBREAKERS;;;${this.createSessionId()}`;
    record.sessionCreatedAt = this.now();
    record.state = "session_saved";
    return { ...record };
  }

  markDeployed(sessionId: string): PairingRecord {
    const record = this.requireBySession(sessionId);
    if (!record.sessionId) throw new Error("Session does not exist");
    record.deployedAt = this.now();
    record.botOnline = true;
    record.state = "deployed";
    return { ...record };
  }

  markDisconnected(sessionId: string): PairingRecord {
    const record = this.requireBySession(sessionId);
    record.botOnline = false;
    record.state = "disconnected";
    return { ...record };
  }

  get(requestId: string): PairingRecord | undefined {
    this.sweepExpired();
    const record = this.records.get(requestId);
    return record ? { ...record } : undefined;
  }

  getBySession(sessionId: string): PairingRecord | undefined {
    this.sweepExpired();
    for (const record of this.records.values()) if (record.sessionId === sessionId) return { ...record };
    return undefined;
  }

  list(): PairingRecord[] {
    this.sweepExpired();
    return [...this.records.values()].map((record) => ({ ...record }));
  }

  /** Deletes un-deployed sessions after the configured 30-minute window. */
  sweepExpired(): string[] {
    const expired: string[] = [];
    const now = this.now();
    for (const [requestId, record] of this.records) {
      if (record.sessionId && !record.deployedAt && record.sessionCreatedAt && now - record.sessionCreatedAt >= this.undeployedSessionTtlMs) {
        record.state = "expired";
        expired.push(record.sessionId);
        this.records.delete(requestId);
      } else if (!record.sessionId && now >= record.codeExpiresAt) {
        this.records.delete(requestId);
      }
    }
    return expired;
  }

  private require(requestId: string): PairingRecord {
    const record = this.records.get(requestId);
    if (!record) throw new Error("Pairing request not found or expired");
    return record;
  }

  private requireBySession(sessionId: string): PairingRecord {
    for (const record of this.records.values()) if (record.sessionId === sessionId) return record;
    throw new Error("Session not found or expired");
  }

  private assertCodeUsable(record: PairingRecord) {
    if (record.state !== "code_generated" || this.now() >= record.codeExpiresAt) {
      this.records.delete(record.requestId);
      throw new Error("Pairing code expired or already used");
    }
  }
}
