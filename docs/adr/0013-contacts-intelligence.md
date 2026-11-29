# 0013 The company directory is a system that learns, not a hand-kept file
Status: accepted · 2026-11-29 · Owner decision · PRD F2, F6, F11, section 8 · TRD 6, 7.3

## Context
A request can only be sent to a verified contact. A directory filled by one person cannot cover the companies test users
have, so a user outside it could send nothing.

## Decision
**Users must never have to find company contacts themselves.** The directory is a system that learns and improves:

- A **demand queue** of companies users have that the directory lacks, stored as **domain and count only**. Small counts are
  suppressed. No personal data.
- **Rule-based discovery** on the company's own domain (privacy, grievance and rights pages), keeping the source URL and the
  snippet the contact came from.
- An **admin review queue**: approve, edit or reject.
- Contact **statuses**: `verified`, `auto_found`, `user_added`, `unknown`, `stale`, with re-check dates.
- **Feedback** from bounces, replies and user-added contacts; users can **report a wrong contact**.
- A company with no verified contact is **never a dead end**: the app says it is being looked for and what happens next, and
  lets the user add a contact they found.

## Rules
1. **No contact is used for sending until it has a source URL and a verified date.** `auto_found`, `user_added` and `unknown`
   never send. A `user_added` contact stays `user_added` until reviewed, including for the user who added it.
2. **Admin never sends** requests or follow-ups.
3. Discovery uses **retrieval with citations**: every suggested contact points to the page and passage it came from. This
   retrieval is also the RAG use that stage 9 extends. Nothing is guessed: no address is built from a pattern.

## Consequences
- Test users (stage 2B) wait for this work (roadmap 3A), and therefore for the admin items it needs.
- Discovery fetches pages from domains that come from users' data, so it needs strict fetch limits (TRD 8.5).
- The local catalog file (roadmap 1.9) stays as the first source; its entries are `verified`.
- The existing `bounced` status stays as a sixth status, because it already blocks sending **[ASSUMPTION]**.

## Decided (owner, 2026-11-29)
- Discovery runs for **every** domain in the queue, on public company sites only. Personal-looking domains (gmail.com and
  similar) are skipped.
- Suppression limits **only what people see**: a count under 5 shows as "fewer than 5" with the domain hidden.
- A verified contact is due for a check at **180 days** (warning) and `stale` at **365 days**. **A stale contact blocks
  sending** until re-checked.

## Open
- The review queue needs the domain to review a contact, even when fewer than 5 users have it (proposed: the queue shows
  domain and contact, never a count under 5 or any user).
- Whether a "wrong contact" report pauses sending on its own (proposed: no; it goes to the top of review).
- Whether discovery runs in the core API (proposed) or in the AI service.
