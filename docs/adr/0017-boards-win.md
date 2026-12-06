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
- The tab bar and side bar list what each board lists.
- **Amended 2026-12-05:** ADR 0016's two-tap sign out is restored. The product tab bar has no "Your data", so the phone
  Overview has a "Your data" button beside the inbox pill (a kept difference from the Home board).

## Kept differences
- The Connect phone screen keeps the account tab bar, and the desktop side bar has a small "Your data" link, so deletion
  and sign-out can always be reached.
- The browser draws the phone's status bar, so the boards' 56px top space is not added.
- Counts in the side bar appear only where they are real (Requests).
- No risk rating is shown for real companies, because none is computed.

## Amendment, 2026-12-05: real data where message headers can tell

Owner instruction. A screen uses real data when it can be worked out from message headers: company, domain, category,
first and last seen, Likely or Possible, Looks unused, and the kinds of message. Everything else stays a labelled sample.

- Overview actions come from real companies; only the alias action is sample. The money figure counts companies that sent
  receipts; Risk says "Not available yet". Subscriptions list those companies as "May have a paid plan", with no amount.
- Money shows that real list, then the board's screen as a labelled sample. Exposure, Aliases and Registry stay samples.
- Company rows keep signals, first and last seen, the self-serve link and filters, beyond the company list board.
- Sample companies are named "Sample ...", so none can be taken for a real company. This differs from every board name.
- Contacts (roadmap 1.9): a local, git-ignored file in development and test. `auto_found` contacts can be drafted and
  shown but never approved or sent (PRD F6-AC8). A checked contact is marked due at 180 days and blocks at 365.
  Lenders, brokers and wallets are not loaded until roadmap 2.2.
- On a phone, board text that was cut with an ellipsis wraps, and controls are at least 44px high.

## Amendment, 2026-12-06: rescan, schedule and two fixes (roadmap 1.13, ADR 0019)

No board draws these, so they follow the app's existing parts:

- **Scan again, "Last scanned", the scan limit, the schedule choice and the one-time notice** are on the Overview and on
  Connect; the Connect and Home boards show none of them.
- **The consent panel has a fifth statement**, "How often". The sign-in and Connect boards show four. The accepted
  "What we read" sentence is unchanged.
- **The "Not mine" page** is headed "Not mine" and its back button returns to the page the person came from. The Not mine
  boards say "Overview" in both places; the owner asked for this.
- **"New since last scan"** is a card above the company list and a "New" mark on a row.
- A request that has been sent no longer says "Not opened yet" on Review and send.
