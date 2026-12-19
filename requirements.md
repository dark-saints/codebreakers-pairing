# Codebreakers Pairing Hub Requirements

## Current release

- Mobile-first responsive site designed for Android-sized screens.
- Simple WhatsApp/Meta-inspired visual language with Codebreakers green branding; prioritize familiarity over a dense hacker-console aesthetic.
- Primary pairing surface with phone number input and temporary pairing-code flow.
- QR pairing surface with refresh affordance.
- Clear lifecycle states: waiting, code generated, linked, session saved, deployed, failed, disconnected.
- Anonymized public monitoring with aggregate counts and masked session labels.
- Statistics for pairing attempts, linked devices, successful deployments, failed attempts, active bots, and disconnected bots.
- Browser diagnostics for battery percentage and approximate network quality when supported; never claim exact cellular signal bars.
- API integration points must be configurable and must not expose secrets in client code.
- Backend/database foundations remain compatible with a later WhatsApp pairing worker.

## Session lifecycle rules

- Every pairing request creates a new request ID and a new one-time pairing code, even when the same WhatsApp number requests repeatedly.
- A generated session that is not deployed within 30 minutes is deleted and cannot be reused.
- When a number requests a new code, older pending, un-deployed, disconnected, or offline sessions for that number are reset.
- An already deployed and online bot is preserved, so the same WhatsApp device can intentionally create a second independent bot session.
- A logged-out, removed, or disconnected bot is treated as offline; its old session is reset when that number starts a fresh pairing.
- Pairing codes are one-time credentials and cannot be linked twice.

## Privacy

- Never display full phone numbers, WhatsApp JIDs, session IDs, or authentication archives on the public monitor.
- The permanent session ID is delivered privately by the future pairing worker; the public website should only show temporary pairing state.
- Device telemetry is best-effort browser telemetry and must be labeled as estimated or unavailable when unsupported.

## Future backend contract

- `POST /api/pair/request` accepts a validated phone number and returns a temporary pairing-code request ID.
- `GET /api/pair/:requestId` returns the current lifecycle state.
- `GET /api/pair/:requestId/qr` returns a QR image or QR payload.
- The pairing worker stores complete auth files, generates `CODEBREAKERS;;;SESSION_ID`, and DMs it to the linked user.
- A deployed bot heartbeat updates deployment status without exposing private credentials.
