# Codebreakers Pairing Hub Architecture

## Product architecture

The app is a mobile-first pairing hub. The frontend owns presentation, temporary pairing-code/QR request UX, client diagnostics, and anonymized monitoring views. A future external or colocated pairing worker will own Baileys/WhatsApp connections, session archival, session-ID generation, and WhatsApp DM delivery. Persistent session data belongs in a database, never the ephemeral web filesystem.

## Design direction

### Design movement
WhatsApp-inspired mobile utility: calm, familiar, friendly, and direct. Codebreakers keeps a small green identity mark but uses the interaction language of a trusted messaging app rather than a hacker dashboard.

### Core principles
- Make the primary pairing action obvious within one thumb reach.
- Use plain language and one clear action per step.
- Keep private credentials and session IDs out of public monitoring surfaces.
- Use motion only for loading, QR refresh, and state feedback.

### Color philosophy
The base uses WhatsApp-like white, warm chat-paper beige, soft gray dividers, and deep teal headers. Codebreakers green is reserved for the brand, primary action, healthy status, and secure-state confirmations.

### Layout paradigm
The main work area is a single readable mobile column. The pairing card comes first, followed by a three-step explanation, device information, and the anonymous public monitor. Desktop simply gives the same column more breathing room.

### Signature elements
- A green circular CB identity mark.
- Rounded white cards and familiar segmented tabs.
- Clear green action buttons and small status pills.

### Interaction philosophy
Every action gives immediate feedback. Pairing starts in a calm idle state, then moves through code generated, linked, session saved, and deployed. Demo mode is visibly labeled until a real API is configured.

### Animation
Use short 160–260ms transitions for controls. Use a slow orbital pulse for the pairing visual, a one-second scan sweep while polling, and a gentle signal pulse only for online states. Respect reduced-motion preferences.

### Typography system
Use a condensed display face for headings and a clean system sans for body copy. Use ui-monospace for session codes, telemetry, timestamps, and endpoint labels. Keep labels uppercase with letter spacing; keep explanations sentence case and short.

### Brand essence
A simple, mobile-first WhatsApp pairing helper for linking and launching Codebreakers bots. Personality: familiar, calm, transparent.

### Brand voice
Headlines are direct and reassuring. CTAs name the next action.
- “Link your WhatsApp.”
- “Get pairing code.”

### Wordmark & logo
A compact white “CB” monogram inside a Codebreakers-green circle. The mark is used like a familiar messaging-app avatar, with the full name beside it in the header.

### Signature brand color
Codebreakers Green `#25D366`, used for primary actions, the avatar, linked/healthy states, and secure confirmations.
