# ADR 0017: the boards win, and unbuilt screens show labelled sample data

2026-12-05 · Accepted by the owner's instruction · Amends ADR 0014 and replaces parts of ADR 0016.

## Decision
The app follows `docs/design/source` on every screen, phone and desktop. Screens of features that are not built are made
from their boards and filled with sample data that is labelled "Sample data"; their actions do nothing and say so.
`apps/web/src/sample/data.ts` is the one place the values live, each with the roadmap item that replaces it. Landing,
portfolio and help sites are static pages made from their boards.

## Rules that outrank a board
- Real data stays real, and a real number is never mixed with a sample one without a label.
- No approval, send or safety rule and no wording gate changes. Statements about approval stay.
- Hedged wording (PRD 4.4); fictional data on example.com only.

## What changes from ADR 0016
- The tab bar and side bar list what each board lists. On the product screens a phone reaches "Your data" through the
  inbox pill and "Inboxes", so signing out takes up to three taps there (it was two), and more from the other tabs.
- Rules ADR 0016 kept on the company rows (signals, self-serve link on the row) give way to the company list board. The
  self-serve link is still shown with the result of drafting.

## Kept differences
- The Connect phone screen keeps the account tab bar, and the desktop side bar has a small "Your data" link, so deletion
  and sign-out can always be reached.
- The browser draws the phone's status bar, so the boards' 56px top space is not added.
- Counts in the side bar appear only where they are real (Requests).
- No risk rating is shown for real companies, because none is computed.
