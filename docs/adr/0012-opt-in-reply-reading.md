# 0012 The classifier may read reply text, only by opt-in
Status: accepted · 2026-11-29 · Owner decision · PRD 4.2, F7, section 8 · TRD 6.6

## Context
Sorting replies needs their text. Today Erase.me fetches headers only.

## Decision
The classifier may read reply text only when **all** of these hold:
- The user **opted in**, with a consent separate from connecting Gmail. It is off by default and can be withdrawn.
- The reply is on a **request that user sent**.
- The text is held **in memory only** and is **never stored** (nor logged).
- A **privacy review** has passed before the feature ships.

## Consequences
- Only the label, confidence and signal tags are stored. The user's own reported answer stays authoritative.
- Reply text is never evidence for the registry (ADR 0011) and never sets an Aadhaar map status (ADR 0006).
- The consent panel's statement that message bodies are not opened must name this exception before it ships.
- **[OPEN]** for the privacy review: the model provider's retention terms (text sent to a provider leaves our memory), redaction
  before sending, and Google's requirements for this use of Gmail data.
