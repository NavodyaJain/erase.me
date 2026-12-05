# Design alignment audit (roadmap D.1)

2026-11-29 · `main` at `7078aef` · Built web app against `docs/design/source` (ADR 0014). **Nothing was fixed and no board was changed.**

## How this was checked
- A production build of `apps/web` ran against the end-to-end API: fake Google and Gmail, fictional companies, test sends only.
- 23 screen states were captured at 390 x 844 and 1440 x 900 (the board sizes), each as the first screen and as the full page, plus the iPhone install hint on a phone.
- Boards were taken from `docs/design/screens`, which match the source apart from the differences recorded in `docs/design/BOARDS.md`.
- Screenshots and side-by-side images are local, under `docs/audit/app/d1/` (git-ignored). Those this pull request shows are attached to it.
- Suspected faults were checked against the page text, styles or code. In full-page images the fixed tab bar and action bar appear part-way down; that is the capture, and is not listed.
- **Not captured:** a scan in progress or failed, reconnect needed, loading and error states, a refused send, a submitted web form, a web-form follow-up, the "update available" banner, the installed app, and widths other than 390 and 1440. Differences there are unknown.

## Meanings
- **Severity:** *blocks use* the person cannot finish the task; *looks wrong* layout, hierarchy, component or wording visibly differs or confuses; *minor* small, or no effect on the task.
- **Reason:** *not built yet*, *built differently on purpose*, *board outdated* (see `docs/design/BOARD-UPDATES.md`), and **unintended**: no decision or missing feature explains it. The fourth was added because the first three do not fit a fault.

## Summary

| Screen group | Blocks use | Looks wrong | Minor | Total | Unintended |
| --- | --- | --- | --- | --- | --- |
| G1 App shell and navigation (every signed-in screen) | 0 | 4 | 2 | 6 | 3 |
| G2 Connect inboxes | 0 | 4 | 5 | 9 | 5 |
| G3 Overview | 1 | 6 | 6 | 13 | 3 |
| G4 Review and send (Approve) | 1 | 4 | 8 | 13 | 7 |
| G5 Requests list and request page (Tracker) | 0 | 7 | 6 | 13 | 8 |
| **Total** | **2** | **25** | **27** | **54** | **26** |

| Reason | Rows |
| --- | --- |
| unintended | 26 |
| not built yet | 15 |
| built differently on purpose | 5 |
| board outdated | 8 |

**Neither "blocks use" row is a screen fault.** One is the missing contact path (roadmap 1.9 and 3A.7), the other the statute gate waiting for the owner (1.10).

## Owner decisions (2026-11-29) and fix progress
The table below is the audit as found at `7078aef`. It is not rewritten as fixes land; this section records what changed.

- The board's brand mark is the right one: **G1.6** is a fault.
- Every **unintended** row is a fault to fix, except the kept differences in ADR 0016 (G1.1, G2.2, G2.3, G3.2, G4.4, G4.8, G4.13).

| Pull request | Row | Result |
| --- | --- | --- |
| `fix/design-shell` | G1.1 | Fixed: no app bar; the phone overview has the brand and inbox pill; "Sign out" is on "Your data" (kept difference, ADR 0016) |
| | G1.2 | Fixed: an icon above each tab label, from the boards' icon set (home, send, mail, lock) |
| | G1.3 | Kept: only screens that exist are listed (PRD F3) |
| | G1.4 | Partly: the side bar now has icons and the brand. Counts and the inbox list are not built, and **no roadmap item builds them** |
| | G1.5 | Fixed: full-width title bar on desktop for every screen; the Requests "Review and send" action sits in it. Connect's buttons move with `fix/design-connect`; the Overview action is not built (G3.12) |
| | G1.6 | Fixed: the mark in the app, the icons and the favicon is the boards' tile with one bar |
| `fix/design-tracker` | G5.1 | Fixed: the four figures are one strip; the note about reports sits below the requests |
| | G5.2, G5.3 | Boards fixed first: reported wording, "Follow up" from day 30 |
| | G5.4 | Fixed: amber banner with a dark button |
| | G5.5 | Fixed: segmented control with counts (kept on the phone, where the board has no filters) |
| | G5.7 | Fixed: larger bar with a legend |
| | G5.9 | Fixed: the line under the title gives counts; the approval reminder shows only while a draft waits |
| | G5.11 | Fixed: "A reply may be due by" shows only while the date is ahead, no reply is found and no follow-up has gone |
| | G5.12 | Fixed: "so the wait goes on" only while nothing but automatic replies has arrived |
| | G5.13 | Fixed: "Follow up" everywhere (PRD F7 wording updated) |
| | G5.6, G5.8, G5.10 | Not built yet |
| `fix/design-review` | G4.1 | Fixed: back link and "N drafts ready" |
| | G4.4 | Kept: the whole draft per card (ADR 0016), in tighter cards with a quiet box |
| | G4.5, G4.10 | Boards fixed first: polite draft, web-form section |
| | G4.7, G4.8 | Fixed: full-width button on one line above the tab bar, the approval rule under it, same words (ADR 0016) |
| | G4.9 | Fixed: "Skip" on the open draft (the same as unticking it) |
| | G4.12 | Fixed: the request page says what applies to its one draft |
| | G4.13 | Kept: approve below the editor (ADR 0016) |
| | G4.2, G4.6 | Unchanged: on purpose (approval rule, statute gate) |
| | G4.3, G4.11 | Not built yet |
| `fix/design-connect` | G2.2 | Fixed: compact row with icon, status line and quiet links; "Scan again" kept (ADR 0016). On a narrow phone the two links wrap under a long address |
| | G2.3 | Kept: connect comes after the consent panel (ADR 0016); board fixed |
| | G2.4 | Fixed: "See what we found" is fixed above the tab bar on a phone and in the title bar on desktop |
| | G2.5 | Board fixed first; the consent wording is shorter in the app and on the sign-in screen, with the same four statements |
| | G2.8, G2.9 | Fixed: two columns on desktop; no "How it works" on a phone |
| | G2.1, G2.6, G2.7 | Not built yet |
| `fix/design-overview` | G3.1 | Board fixed first: hedged headline and wording. The app keeps the title "Overview"; the headline is not built |
| | G3.2 | Kept: four compact figures (ADR 0016); board fixed to four |
| | G3.4 | Fixed: Companies, Money, Risk, Control |
| | G3.6 | Fixed: an icon on each action and the action count |
| | G3.10 | Not changed: the company list needs a board first; it is drawn with the account boards for approval |
| | G1.4 | Fixed: the side bar lists inboxes with their state and has "Add another Gmail", which opens Connect. Counts beside the navigation items are still not built |
| | G3.3, G3.7 | Unchanged: on purpose |
| | G3.5, G3.8, G3.9, G3.11 to G3.13 | Not built yet |
| `fix/design-account` | Screens with no board | Aligned to the boards approved on 2026-12-01: consent panel, "Your data" (two columns on desktop, full-width buttons), offline (brand), install hint position, request page (status line, editor beside approval, a reported answer first). Content the boards leave out is kept: request text and activity on sent requests, and the answer choices on a reported one. "Sign out" stays in the header on desktop too (ADR 0016) |
| `feat/not-mine-web` | Company list and "Not mine" | Company rows as the list board draws them (first letter, "Draft request", "Keep this", "Not mine"), with the checkbox kept so several can be drafted at once (owner decision, 2026-12-01). "Not mine" asks first, under the row. Its list with undo is at `/overview/not-mine`. Kept beyond the boards: first-seen date, signals, self-serve link, "Open request", filters. "No verified contact" and "What you can do" belong to roadmap 1.9 |

## Differences

### G1 App shell and navigation (every signed-in screen)

| # | Screen | Board shows | App shows | Severity | Reason |
| --- | --- | --- | --- | --- | --- |
| G1.1 | Phone, top | No app bar. Home shows the brand and an inbox count pill; other screens start with a title or a back link | A white bar with the wordmark and a large "Sign out" button on every screen, about 100 of 844 pixels | looks wrong | unintended |
| G1.2 | Phone, tab bar | An icon above each label | Text labels only | looks wrong | unintended |
| G1.4 | Desktop, sidebar | Icons, a count beside each item, the inbox list with status dots, "Add another Gmail" | Four text links; no icons, counts or inbox list | looks wrong | not built yet |
| G1.5 | Desktop, page header | A full-width title bar with subtitle and the main actions | No title bar: the title sits inside the content column and actions are placed lower down | looks wrong | unintended |
| G1.3 | Phone, tab bar | Home, Money, Exposure, Requests, Aliases | Overview, Requests, Inboxes, Your data (only screens that exist, PRD F3) | minor | built differently on purpose |
| G1.6 | Brand mark | A blue square with one white bar | The wordmark from `packages/ui` assets, a square with three bars. Which is current needs confirming | minor | board outdated |

### G2 Connect inboxes

| # | Screen | Board shows | App shows | Severity | Reason |
| --- | --- | --- | --- | --- | --- |
| G2.2 | Connect | One compact row per inbox: mail icon, status line, a quiet "Disconnect" link | No icon; two chips, then "Scan again" and an accented "Disconnect" button on their own row | looks wrong | unintended |
| G2.3 | Connect, phone | "Add another Gmail" directly under the inbox list | "Connect another Gmail" after the long consent panel, below the first screen | looks wrong | unintended |
| G2.4 | Connect, phone | "See what we found": full-width main button, fixed at the bottom | A secondary button after the consent panel, far below the first screen | looks wrong | unintended |
| G2.8 | Connect, desktop | Two columns: inboxes and "How it works" left, the data panel right | One column: inboxes, data panel, buttons, then "How it works" | looks wrong | unintended |
| G2.1 | Connect, phone | "Step 1 of 2" indicator | None | minor | not built yet |
| G2.5 | Connect | A one-line note ("Read-only access…") | A four-part consent panel that also says sending permission is asked for (PRD F1) | minor | board outdated |
| G2.6 | Connect, phone | "What we will show first" priority card | None | minor | not built yet |
| G2.7 | Connect | Note that company-managed Workspace accounts are not supported | None | minor | not built yet |
| G2.9 | Connect, phone | No "How it works" block | A "How it works" list at the bottom | minor | unintended |

### G3 Overview

| # | Screen | Board shows | App shows | Severity | Reason |
| --- | --- | --- | --- | --- | --- |
| G3.13 | Overview, draft results | No board | A company with no verified contact says it is blocked and offers no next step (roadmap 1.9, 3A.7) | blocks use | not built yet |
| G3.1 | Overview, phone | Headline "312 companies hold your data" with the inbox count | Title "Overview" and a note that these are hints. The board wording also breaks PRD 4.4 | looks wrong | board outdated |
| G3.2 | Overview, phone | Three compact figures in one row | Four large cards in two rows; the company list starts near the bottom of the first screen | looks wrong | unintended |
| G3.6 | Overview, "Do this next" | An icon and a button on each row, and an action count | Plain text rows; no icon or count | looks wrong | unintended |
| G3.10 | Overview, company list | No board shows a company list | About 300 pixels per company on a phone, with the same sentence repeated. With hundreds of companies this is likely to be unusable (not tested) | looks wrong | board outdated |
| G3.11 | Overview, company chip | Board and ADR 0007 words differ: ADR says "Needed for your account" | "Must keep" chip | looks wrong | not built yet |
| G3.12 | Overview, desktop | KYC, Subscriptions and Requests panels; "Review 6 drafts" in the header | None of them | looks wrong | not built yet |
| G3.3 | Overview | Money and Risk figures | "Not available yet" in large text | minor | built differently on purpose |
| G3.4 | Overview, desktop | Order: Companies, Money, Risk, Control | Order: Companies, Control, Money, Risk | minor | unintended |
| G3.5 | Overview | A progress bar in the Control figure | None | minor | not built yet |
| G3.7 | Overview, "Do this next" | Every action has a button | "Choose companies to ask" has none (the list is on the same screen) | minor | built differently on purpose |
| G3.8 | Overview, "Do this next" | Renewal, Aadhaar and leak actions | None | minor | not built yet |
| G3.9 | Overview, phone | A "5 requests sent" card with a progress bar | None | minor | not built yet |

### G4 Review and send (Approve)

| # | Screen | Board shows | App shows | Severity | Reason |
| --- | --- | --- | --- | --- | --- |
| G4.6 | Review and request | A draft that can be approved | An `[OPEN]` paragraph of internal instructions; every draft is blocked until it is edited out or the owner flips the statute flag (roadmap 1.10) | blocks use | built differently on purpose |
| G4.4 | Review | Compact rows; one short preview inside the list | A tall card per draft with the full text and large controls | looks wrong | unintended |
| G4.7 | Review, phone | "Approve and send 5" on one line | "Approve and send 0" wraps onto three lines | looks wrong | unintended |
| G4.8 | Review | Full-width button fixed at the bottom, with "Nothing is sent until you tap this" | A floating card with a long hint and a small button over the draft text | looks wrong | unintended |
| G4.12 | Request page, drafted | Approval beside the draft | The hint reads "Open every chosen draft to continue" on a page with one draft and nothing to choose | looks wrong | unintended |
| G4.1 | Review | Back link and "6 drafts ready" | "Review and send", no back link | minor | unintended |
| G4.2 | Review | Rows already ticked | Nothing ticked; each chosen draft must be opened before approval (PRD F6) | minor | built differently on purpose |
| G4.3 | Review | Risk chips, "Riskiest first" | None | minor | not built yet |
| G4.5 | Review and request | A short demand citing Section 12 | A polite request in several paragraphs (PRD F6) | minor | board outdated |
| G4.9 | Review | "Skip" on the open draft | No "Skip"; leaving a draft unticked skips it | minor | unintended |
| G4.10 | Review | No web-form section | A separate web-form section with copy and form link | minor | board outdated |
| G4.11 | Review | A "May keep records by law" row | None (roadmap 2.2) | minor | not built yet |
| G4.13 | Request page, drafted | "Approve and send" next to the preview | The button is far below the editor | minor | unintended |

### G5 Requests list and request page (Tracker)

| # | Screen | Board shows | App shows | Severity | Reason |
| --- | --- | --- | --- | --- | --- |
| G5.1 | Requests, phone | Four figures in one row | Four cards in two rows and a sentence; no request is visible on the first screen | looks wrong | unintended |
| G5.4 | Requests, follow-up banner | A compact amber banner with a dark button | A white card with a blue button | looks wrong | unintended |
| G5.5 | Requests, filters | Segmented tabs with counts (desktop); none on phone | Large buttons without counts, wrapping to two rows on a phone | looks wrong | unintended |
| G5.6 | Requests, rows | Company initial, the latest event and its date | An underlined name and the sent date; what was reported, and when, is not shown | looks wrong | not built yet |
| G5.8 | Requests, desktop | A table with a row action, and a draft panel beside it | A single plain list | looks wrong | not built yet |
| G5.11 | Request page, after the date or a reply | No board | "A reply may be due by …" stays after a follow-up was sent past that date, and after a reply | looks wrong | unintended |
| G5.12 | Request page, reply received | No board | With a reply found, the automatic-reply note still says "so the wait goes on", which reads as a contradiction | looks wrong | unintended |
| G5.2 | Requests | Sent, Deleted, Replied, Waiting | Sent, Replied, Waiting, Reported erased (PRD 4.4) | minor | board outdated |
| G5.3 | Requests | "Chase now" at day 21; "Confirmed deletion" | "Follow up" from day 30; "Reported erased" | minor | board outdated |
| G5.7 | Requests, rows | A progress bar with a "Sent, Replied, Deleted" legend | A very small bar with no legend | minor | unintended |
| G5.9 | Requests | Subtitle states counts | "Review each draft, then approve it" even when there is nothing to review | minor | unintended |
| G5.10 | Requests | "Download proof pack" and "Who honors deletion" | None (roadmap 7.1, 10.3) | minor | not built yet |
| G5.13 | Follow-up wording | "Chase now" (outdated) | "Follow up" on the list, "Follow up?" on the request page | minor | unintended |

## Screens with no board
Not counted above: there is nothing to compare with. D.5 draws their boards (`BOARD-UPDATES.md`, section 3) before they are aligned.

| Screen | Observed |
| --- | --- |
| Sign-in | Brand, headline, button, consent panel. Nothing visibly broken |
| Overview and Connect, empty | Readable; same card sizes as the filled states |
| Request page: web form, sent, automatic reply, reply, reported answer, follow-up due, drafted, sent | The full request text is always expanded, so pages are long. Faults seen are rows in G5 |
| Your data, and deletion pending | Plain stacked cards; the tab bar shows only "Your data" while paused |
| Deleted | Centred message and button |
| Offline | Centred message and button; unlike sign-in and Deleted it shows no brand |
| iPhone install hint | Appears on the first visit to sign-in and covers part of the consent text; it can be dismissed |

## Proposed fix pull requests
One per screen group, in this order. Each starts by fixing or drawing its boards (D.5, ADR 0014). They fix the **unintended** rows; rows marked *not built yet* stay with their roadmap items; *on purpose* and *outdated* rows are board changes.

| Order | Branch | Rows to fix | Looks wrong / minor among them | Why here |
| --- | --- | --- | --- | --- |
| 1 | `fix/design-shell` | G1.1, G1.2, G1.5 | 3 / 0 | Every signed-in screen sits in this frame, so later fixes are drawn inside it. Boards first: navigation with only the built items, and the brand mark |
| 2 | `fix/design-tracker` | G5.1, G5.4, G5.5, G5.7, G5.9, G5.11, G5.12, G5.13 | 5 / 3 | Most faults: requests hidden below the first screen and two confusing messages. Boards first: reported wording, request states |
| 3 | `fix/design-review` | G4.1, G4.4, G4.7, G4.8, G4.9, G4.12, G4.13 | 4 / 3 | The step where something is sent: wrapped button, covering action bar, misleading hint. Boards first: polite draft, web-form section |
| 4 | `fix/design-connect` | G2.2, G2.3, G2.4, G2.8, G2.9 | 4 / 1 | Main actions below the first screen; two-column desktop layout. Boards first: consent panel |
| 5 | `fix/design-overview` | G3.2, G3.4, G3.6 | 2 / 1 | Few faults to fix now: most of its rows wait for features. The company list needs a board before it can be redesigned |
| 6 | `fix/design-account` | none counted yet | - | Sign-in, Your data, deletion pending, Deleted, offline, install hint. Only after D.5 draws their boards |

Worst first, by the number of *looks wrong* rows each can fix (a tie goes to the sending step), with one exception: the shell comes first because the other groups sit inside it.

## To confirm
1. Which brand mark is current (G1.6).
2. Rows marked *unintended* may include choices that were never written down; marking one "on purpose" needs an ADR.
3. Whether the *board outdated* wording rows are settled by editing the boards only.

## D.1b: the states D.1 did not capture

2026-12-01 · built from `feat/not-mine-web` (`ae95959`). **Nothing was fixed and no board was changed.**

### How this was checked
- 47 states against the end-to-end API (fake Google and Gmail, fictional companies, test sends only). Screenshots are local, in
  `docs/audit/app/d1b/` (git-ignored), with side-by-side sheets in `sheets/`.
- Real: the web-form request and its follow-up. **Produced in the browser:** loading (answers held back), errors (503, or no
  connection), scan states and reconnect (answers changed), refused sends (problem answers), a waiting update (a stand-in
  service worker) and the installed app (`navigator.standalone`).
- Sizes: 390 x 844 and 1440 x 900; main screens also at 320, 768, 1024 and 1920 wide.
- **Still not captured:** a real service-worker update, an installed app on a device (safe areas), a failed "Delete my data" or
  undo, and a refused sign-in. In the web-form follow-up captures only the server clock was moved, so the date line is not judged.
- No board shows these states, so the reason is **fault** (it misleads or fails) or **no board**.

### Found

| # | State | App shows | Severity | Reason |
| --- | --- | --- | --- | --- |
| S1 | Any signed-in screen, when only `GET /v1/me/deletion` fails | "Loading" for good, while the call is repeated without limit: 2,590 calls in 1.5 s in a test probe with a 404 answer, and still loading after 30 s in the browser with 503. The gate waits while the call is pending; the frame inside it asks again as soon as it is shown, which makes it pending again | blocks use | fault |
| S2 | Overview, when its calls fail | "0 may hold your data", "0 requests sent" and "Connect a Gmail", above an error. None of it is known | looks wrong | fault |
| S3 | Request page, refused send | "Saved. Open the draft again before approving." stays after the draft was opened, approved and refused | looks wrong | fault |
| S4 | Refused send: daily limit, or inbox not connected | "Try again" is offered, though trying again cannot work yet; an unconnected inbox has no link to Inboxes | looks wrong | fault |
| S5 | Overview, failed scan | Nothing says a scan did not finish; only Inboxes does | looks wrong | no board |
| S6 | Request page, loading and error | No title or back link while loading; on an error the way back sits under the message. On desktop the content touches the top edge | minor | fault |
| S7 | Web-form follow-up draft | The open-line warning says "before approving", but a web form has no approval step | minor | fault |
| S8 | Inboxes, needs reconnecting | The text says to disconnect and connect again; there is no "Reconnect" action, though the overview offers one by that name | minor | no board |
| S9 | Inbox status on a narrow phone | A wrapped status line begins with the "·" separator | minor | fault |
| S10 | Update available | The banner covers content and cannot be put aside | minor | no board |
| S11 | Loading: overview and session | An empty "Do this next" card; before sign-in is known, bare blocks with no brand or navigation | minor | no board |
| S12 | Whole app unreachable | The message and "Try again" alone, with no brand | minor | no board |
| S13 | "Not mine" list, empty | The empty message and the note run together | minor | fault |
| S14 | 1920 wide | Content stretches the full width; lines and cards become very long | minor | no board |
| S15 | 320 wide | No sideways scrolling anywhere. The four overview figures are cramped ("Not available yet" takes three lines) | minor | no board |

Totals: 1 blocks use, 4 look wrong, 10 minor; 8 faults, 7 with no board. No screen scrolls sideways at any width captured.

### Proposed order
1. S1 alone, with a test, before anything else: it can stop every signed-in screen and loads the API without limit.
2. S2, S3, S4 and S7: what the person is told during failures.
3. Boards for S5, S8, S10, S11, S12 and S14 (D.6), then the rest.

