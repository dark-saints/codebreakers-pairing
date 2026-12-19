import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BatteryCharging,
  Check,
  Copy,
  HelpCircle,
  Link2,
  LockKeyhole,
  Menu,
  MoreVertical,
  QrCode,
  RefreshCw,
  ScanLine,
  Server,
  ShieldCheck,
  Smartphone,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { pairingApiUrl, pairingDemoMode } from "../lib/pairingApi";

const fallbackCode = "7X4-K9P";
const statusRows = [
  { id: "A7••QX", phone: "+254 •••• 614", state: "Connected", tone: "online", time: "12s ago" },
  { id: "M4••TR", phone: "+234 •••• 088", state: "Session saved", tone: "saved", time: "48s ago" },
  { id: "P9••VX", phone: "+91 •••• 721", state: "Pairing failed", tone: "failed", time: "2m ago" },
];

function DeviceInfo() {
  const [battery, setBattery] = useState<number | null>(null);
  const [network, setNetwork] = useState("Unavailable");
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; addEventListener: (event: string, fn: () => void) => void }> };
    let device: { level: number; addEventListener: (event: string, fn: () => void) => void } | undefined;
    const update = () => device && setBattery(Math.round(device.level * 100));
    nav.getBattery?.().then((value) => { device = value; update(); value.addEventListener("levelchange", update); }).catch(() => undefined);
    const connection = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
    setNetwork(connection?.effectiveType ? connection.effectiveType.toUpperCase() : "ESTIMATED");
  }, []);
  return <div className="device-info"><div className="info-item"><BatteryCharging size={18} /><div><span>Battery</span><b>{battery === null ? "Unavailable" : `${battery}%`}</b></div></div><div className="info-divider" /><div className="info-item"><Wifi size={18} /><div><span>Network</span><b>{network}</b></div></div></div>;
}

export default function Home() {
  const [mode, setMode] = useState<"code" | "qr">("code");
  const [phone, setPhone] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [stage, setStage] = useState<"idle" | "loading" | "ready">("idle");
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrTick, setQrTick] = useState(30);
  const qrSeed = useMemo(() => `codebreakers-${qrTick}-${pairingCode || "waiting"}`, [pairingCode, qrTick]);

  useEffect(() => {
    if (mode !== "qr") return;
    const timer = window.setInterval(() => setQrTick((value) => value <= 1 ? 30 : value - 1), 1000);
    return () => window.clearInterval(timer);
  }, [mode]);

  const requestPairing = async () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) { toast.error("Enter your full number with country code."); return; }
    setStage("loading");
    if (!pairingDemoMode) {
      try {
        const response = await fetch(`${pairingApiUrl}/api/pair/request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneNumber: digits }) });
        if (!response.ok) throw new Error("Request failed");
        const payload = await response.json() as { code?: string; pairingCode?: string };
        const code = payload.code ?? payload.pairingCode;
        if (!code) throw new Error("No code returned");
        setPairingCode(code); setStage("ready"); toast.success("Your pairing code is ready");
      } catch { setStage("idle"); toast.error("The pairing service is unavailable. Try again shortly."); }
      return;
    }
    window.setTimeout(() => { setPairingCode(fallbackCode); setStage("ready"); toast.success("Demo pairing code ready"); }, 650);
  };

  const copyCode = async () => {
    if (!pairingCode) return;
    await navigator.clipboard?.writeText(pairingCode);
    setCopied(true); toast.success("Code copied");
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="whatsapp-page">
      <header className="app-header">
        <div className="header-inner"><div className="brand"><div className="brand-icon">CB</div><div><strong>Codebreakers</strong><span>Pairing hub</span></div></div><div className="header-actions"><button aria-label="Help"><HelpCircle size={20} /></button><button aria-label="Menu" onClick={() => setMenuOpen(true)}><MoreVertical size={21} /></button></div></div>
      </header>
      {menuOpen && <div className="menu-sheet"><button className="close-menu" onClick={() => setMenuOpen(false)}><X size={20} /></button><div className="menu-logo">CB</div><h2>Codebreakers pairing</h2><p>Link WhatsApp, receive your private session, then deploy your bot.</p><span className="demo-pill">{pairingDemoMode ? "Demo mode" : "Pairing API connected"}</span></div>}
      <main className="page-main">
        <section className="welcome"><div className="welcome-avatar"><Link2 size={24} /></div><div><h1>Link your WhatsApp</h1><p>Pair your phone in a few simple steps.</p></div></section>
        <section className="pair-card"><div className="card-title"><div><h2>Pair a device</h2><p>Choose how you want to connect.</p></div><span className={`status-pill ${pairingDemoMode ? "demo" : "ready"}`}><i /> {pairingDemoMode ? "Demo" : "Ready"}</span></div><div className="mode-switch"><button className={mode === "code" ? "active" : ""} onClick={() => setMode("code")}><Smartphone size={18} />Phone number</button><button className={mode === "qr" ? "active" : ""} onClick={() => setMode("qr")}><QrCode size={18} />QR code</button></div>{mode === "code" ? <div className="pair-form"><label htmlFor="phone">Your WhatsApp number</label><div className="phone-field"><span>+</span><input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Country code and number" inputMode="tel" /></div><button className="green-button" onClick={requestPairing} disabled={stage === "loading"}>{stage === "loading" ? <><RefreshCw className="spin" size={17} /> Creating code...</> : "Get pairing code"}</button>{stage === "ready" && <div className="code-box"><div className="code-check"><Check size={15} /> Temporary code ready <span>60 sec</span></div><div className="code-value"><strong>{pairingCode}</strong><button aria-label="Copy code" onClick={copyCode}>{copied ? <Check size={19} /> : <Copy size={19} />}</button></div><p>On your phone, open WhatsApp → Linked devices → Link with phone number instead.</p></div>}</div> : <div className="qr-panel"><div className="qr-box"><div className="qr-corner top-left" /><div className="qr-corner top-right" /><div className="qr-corner bottom-left" /><div className="qr-corner bottom-right" /><div className="fake-qr">{Array.from({ length: 64 }).map((_, index) => <i key={index} className={(index * 17 + qrSeed.length) % 5 === 0 ? "empty" : ""} />)}</div><ScanLine className="qr-scan" size={155} /></div><p>Open WhatsApp → Linked devices → Link a device.</p><button className="refresh-link" onClick={() => setQrTick(30)}><RefreshCw size={15} /> New QR code in {qrTick}s</button></div>}<div className="safe-note"><ShieldCheck size={17} /><span>Your permanent session ID is sent privately to your WhatsApp after linking.</span></div></section>
        <section className="steps-card"><div className="section-heading"><h2>What happens next?</h2><span>3 steps</span></div><div className="steps"><div className="step"><span>1</span><div><b>Link your phone</b><p>Use the code or scan the QR.</p></div></div><div className="step"><span>2</span><div><b>Get your session</b><p>We send it to your WhatsApp DM.</p></div></div><div className="step"><span>3</span><div><b>Deploy your bot</b><p>Paste the session into Heroku or Render.</p></div></div></div></section>
        <section className="device-card"><div className="section-heading"><h2>Your connection</h2><Activity size={19} /></div><DeviceInfo /><p>Battery and network details are approximate browser readings.</p></section>
        <section className="monitor-card" id="monitor"><div className="section-heading"><div><h2>Public monitor</h2><p>Anonymous network activity</p></div><span className="online-label"><i /> Live</span></div><div className="number-grid"><div><strong>73</strong><span>Active bots</span></div><div><strong>96</strong><span>Linked devices</span></div><div><strong>91</strong><span>Deployed</span></div><div><strong>18</strong><span>Disconnected</span></div></div><div className="activity-list">{statusRows.map((row) => <div className="activity-row" key={row.id}><span className={`activity-dot ${row.tone}`} /><div><b>{row.state}</b><small>{row.phone}</small></div><time>{row.time}</time></div>)}</div><div className="privacy-note"><LockKeyhole size={15} /> Numbers and session IDs are hidden for privacy.</div></section>
        <footer><div className="footer-brand"><div className="brand-icon small">CB</div><span>Codebreakers</span></div><span>Secure pairing</span></footer>
      </main>
    </div>
  );
}
