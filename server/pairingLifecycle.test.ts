import { describe, expect, it } from "vitest";
import { PairingLifecycleStore } from "./pairingLifecycle";

function testStore() {
  let now = 1_000;
  let id = 0;
  const store = new PairingLifecycleStore({
    now: () => now,
    createId: () => `request-${++id}`,
    createCode: () => `CODE-${id}`,
    createSessionId: () => `session-${id}`,
  });
  return { store, advance: (ms: number) => { now += ms; } };
}

describe("pairing lifecycle", () => {
  it("gives every request a fresh code and request id", () => {
    const { store } = testStore();
    const first = store.requestPairing("+254700000001");
    const second = store.requestPairing("+254700000001");
    expect(second.requestId).not.toBe(first.requestId);
    expect(second.pairingCode).not.toBe(first.pairingCode);
  });

  it("deletes an un-deployed session after 30 minutes", () => {
    const { store, advance } = testStore();
    const request = store.requestPairing("+254700000001");
    store.markLinked(request.requestId);
    const session = store.createSession(request.requestId);
    advance(30 * 60_000);
    expect(store.getBySession(session.sessionId!)).toBeUndefined();
    expect(store.sweepExpired()).toEqual([]);
  });

  it("resets an offline old session when the same number requests a new code", () => {
    const { store } = testStore();
    const oldRequest = store.requestPairing("+254700000001");
    store.markLinked(oldRequest.requestId);
    const oldSession = store.createSession(oldRequest.requestId);
    store.markDisconnected(oldSession.sessionId!);
    const newRequest = store.requestPairing("+254700000001");
    expect(store.get(oldRequest.requestId)).toBeUndefined();
    expect(newRequest.requestId).not.toBe(oldRequest.requestId);
  });

  it("keeps an online deployed session while allowing a second session", () => {
    const { store } = testStore();
    const firstRequest = store.requestPairing("+254700000001");
    store.markLinked(firstRequest.requestId);
    const firstSession = store.createSession(firstRequest.requestId);
    store.markDeployed(firstSession.sessionId!);
    const secondRequest = store.requestPairing("+254700000001");
    expect(store.getBySession(firstSession.sessionId!)).toBeDefined();
    expect(secondRequest.requestId).not.toBe(firstRequest.requestId);
  });

  it("does not allow a pairing code to be reused after linking", () => {
    const { store } = testStore();
    const request = store.requestPairing("+254700000001");
    store.markLinked(request.requestId);
    expect(() => store.markLinked(request.requestId)).toThrow("expired or already used");
  });
});
