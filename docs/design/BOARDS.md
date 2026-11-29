# Board index

2026-11-29. Which board each screen is built from, and the roadmap item that builds it.

## Precedence (owner decision, ADR 0014)
`source/*.dc.html` (with `source/_runtime/`) is the board source. It **wins over** the exported images in `screens/` and over
any Figma file. A difference between them is **recorded here**, never silently picked.

## Boards (34)

"Built" items are aligned in stage D (D.1 audit, D.2 fixes).

### User app, phone (390 wide)

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `Connect.dc.html` | `01-connect-inboxes.png` | Connect inboxes | Built 1.1; D.2 |
| `Home.dc.html` | `02-home.png` | Overview | Built 1.3; D.2; completed by 2.8 |
| `Money.dc.html` | `03-money-leaks.png` | Money | 2.1 |
| `KYC.dc.html` | `04-kyc-exposure.png` | Exposure / KYC | 2.4 |
| `Approve.dc.html` | `05-approve-requests.png` | Review and send | Built 1.4; D.2; 2.2 |
| `Tracker.dc.html` | `06-request-tracker.png` | Request tracker | Built 1.5; D.2; proof pack 7.1 |
| `Leak.dc.html` | `07-leak-trace.png` | Leak trace | 2C.1 |
| `Registry.dc.html` | `08-who-honors-deletion.png` | Registry | 10.3 |

### User app, desktop

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `Desktop.dc.html` | `desktop-overview.png` | Overview | Built 1.3; D.2; 2.8 |
| `DesktopRequests.dc.html` | `desktop-requests.png` | Requests | Built 1.4, 1.5; D.2; 7.1 |
| `DesktopConnect.dc.html` | `desktop-connect-inboxes.png` | Connect inboxes | Built 1.1; D.2 |
| `DesktopMoney.dc.html` | `desktop-money.png` | Money | 2.1 |
| `DesktopKYC.dc.html` | `desktop-exposure.png` | Exposure | 2.4 |
| `DesktopLeak.dc.html` | `desktop-aliases.png` | Aliases | 2C.1 |
| `DesktopRegistry.dc.html` | `desktop-registry.png` | Registry | 10.3 |

### Admin

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `AdminAudit.dc.html` | `admin-audit-log.png` | Audit log | 3.1; export 3.7 |
| `AdminUsers.dc.html` | `admin-users.png` | Users | 3.2 |
| `AdminLookup.dc.html` | `admin-look-up-a-user.png` | Look up a user | 3.2 |
| `AdminCompanies.dc.html` | `admin-companies.png` | Companies | 3.3; statuses 3A.4 |
| `AdminOverview.dc.html` | `admin-overview.png` | Overview | 3.5 |
| `AdminRequests.dc.html` | `admin-requests.png` | Requests | 3.5; label review 9.4 |
| `AdminTickets.dc.html` | `admin-tickets.png` | Support inbox | 4.3 |
| `AdminTicket.dc.html` | `admin-ticket-detail.png` | Ticket detail | 4.3; saved replies 4.5 |

### Help centre

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `SupportHome.dc.html` | `support-help-home.png` | Help home | 4.1 |
| `SupportArticle.dc.html` | `support-docs-article.png` | Article | 4.1 |
| `SupportBlog.dc.html` | `support-guides.png` | Guides listing | 4.4 |
| `SupportNewTicket.dc.html` | `support-raise-a-ticket.png` | Report a problem | 4.2 |
| `SupportMyTickets.dc.html` | `support-my-tickets.png` | My tickets | 4.2 |

### Consumer landing page

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `Main.dc.html` | `landing-page.png` | Landing | 5.2; demo 5.3; FAQ 5.4; leaderboard 10.3 |

### Portfolio site

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `ProductHome.dc.html` | `product-home.png` | Home | PF.1 |
| `ProductRoadmap.dc.html` | `product-roadmap.png` | Roadmap | PF.4 |
| `ProductResearch.dc.html` | `product-research.png` | Research | PF.7 |
| `ProductCaseStudy.dc.html` | `product-case-study.png` | Case study | PF.6 |
| `ProductLog.dc.html` | `product-build-log.png` | Build log | PF.6 |

## Differences between source and exports

Checked 2026-11-29: renders of the source boards (taken for the traceability audit; the boards have not changed since the
first commit) compared pixel by pixel with `screens/`. All 34 boards have exactly one image, and no image lacks a board.

| Result | Boards |
| --- | --- |
| No pixel differs beyond a small tolerance | 27 |
| Differs: **animated counter** caught at another moment ("180" in the export, "166" in the render) | `Main` |
| Differs in a few pixels; no visible change in the areas inspected (text and shadow smoothing) | `Desktop`, `Tracker`, `Registry`, `AdminTickets`, `SupportHome`, `SupportNewTicket` |

Naming differences (images are named from titles in `source/canvas.json`): `KYC` and `DesktopKYC` titles say "KYC exposure"
and "Exposure"; `DesktopLeak` exports as `desktop-aliases`; `ProductLog` as `product-build-log`; `SupportBlog` as
`support-guides`; `SupportNewTicket` as `support-raise-a-ticket`.

Figma: no Figma file or export is in the repository, so none was compared. The source wins over any Figma file.

## Planned screens with no board (roadmap D.6)

Drawn **before** the stage that builds them starts. Existing boards, including the admin ones, are not redrawn.

| Before | Screens with no board |
| --- | --- |
| Stage 1 remaining items | "Not mine": control, confirmation, list with undo (1.8). Contact and no-contact states (1.9) |
| Stage 2 | "May have to keep records" row and draft (2.2); outcome "Company cited a legal record-keeping reason" (2.3); Aadhaar map, phone and desktop (2.5); correct and merge companies (2.7); "Download my data" (2.9) |
| Stage 3 | Admin sign-in with second factor, and roles (3.1); company edit form (3.3); content CMS (3.4); operations (3.5); performance (3.6); audit export (3.7) |
| Stage 3A | Contact review queue and demand queue (3A.3, 3A.1); no verified contact and "add a contact you found" (3A.7); "report a wrong contact" (3A.8); coverage (3A.6); check-due and stale states (3A.4) |
| Stage 4 | In-app "Report a problem" entry (4.2); installable help centre prompt (4.6) |
| Stage 5 | Privacy policy, terms and grievance contact pages (5.1) |
| Stage 6 | Notification settings, web push opt-in, email layouts (6.1 to 6.3) |
| Stage 7 | Proof pack document and download (7.1) |
| Stage 8 | Bounced request for the user, and the admin task (8.1, 8.2) |
| Stage 9 | Reply reading consent and withdrawal (9.3); suggested label beside the user's answer (9.4); AI follow-up and contact suggestions where they show new states (9.6, 9.7) |
| Stage 10 | Methodology page (10.1); company claim, statement, correction, private view and admin review (10.4) |
| Portfolio site | Document pages for PRD, TRD and ADRs (PF.3); audit page (PF.4); board gallery (PF.5); results page (PF.8) |

Stages 2C and 11 add no screen without a board, apart from measures shown in Performance (3.6). Stage 12 adds none.

Screens **already built** that have no board (sign-in, empty states, draft results, request states, follow-up, "Your data",
deletion, offline and install) are not planned screens: D.5 draws them (`BOARD-UPDATES.md`, section 3).
