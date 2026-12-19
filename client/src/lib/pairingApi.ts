export const pairingApiUrl = (import.meta.env.VITE_PAIRING_API_URL ?? "").replace(/\/+$/, "");
export const pairingDemoMode = pairingApiUrl.length === 0;
