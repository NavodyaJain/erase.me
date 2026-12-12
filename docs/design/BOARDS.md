# Board index

2026-11-29. Which board each screen is built from, and the roadmap item that builds it.

## Precedence (owner decision, ADR 0014)
`source/*.dc.html` (with `source/_runtime/`) is the board source. It **wins over** the exported images in `screens/` and over
any Figma file. A difference between them is **recorded here**, never silently picked.

## Boards (34 original, and the proposed ones below)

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

## Added boards (39), approved by the owner on 2026-12-01

Drawn for screens that had none (roadmap D.5 and D.6). Screens already built follow the app's current words; planned screens
follow the PRD. Fictional data only. **"(planned)" and "(3a)" are board annotations, not product copy:** nothing marked so is
built as a dead button or option. After approval, the consent sentence was restored, and wording that differed from the
built app (sign-in introduction, deletion steps, the Google notice) was corrected to the app's.

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `SignIn.dc.html` | `sign-in.png` | Sign in | Built 1.1; stage D (`fix/design-account`) |
| `DesktopSignIn.dc.html` | `desktop-sign-in.png` | Desktop · Sign in | Built 1.1; stage D (`fix/design-account`) |
| `YourData.dc.html` | `your-data.png` | Your data | Built 1.6; stage D; download 2.9 |
| `DesktopYourData.dc.html` | `desktop-your-data.png` | Desktop · Your data | Built 1.6; stage D; download 2.9 |
| `YourDataPending.dc.html` | `deletion-pending.png` | Deletion pending | Built 1.6; stage D |
| `DesktopYourDataPending.dc.html` | `desktop-deletion-pending.png` | Desktop · Deletion pending | Built 1.6; stage D |
| `Deleted.dc.html` | `deleted.png` | Deleted | Built 1.6; stage D |
| `DesktopDeleted.dc.html` | `desktop-deleted.png` | Desktop · Deleted | Built 1.6; stage D |
| `Offline.dc.html` | `offline.png` | Offline | Built 1.7; stage D |
| `DesktopOffline.dc.html` | `desktop-offline.png` | Desktop · Offline | Built 1.7; stage D |
| `InstallHint.dc.html` | `install-hint.png` | Install hint | Built 1.7; stage D |
| `RequestDraft.dc.html` | `request-draft.png` | Request draft | Built 1.4; stage D |
| `DesktopRequestDraft.dc.html` | `desktop-request-draft.png` | Desktop · Request draft | Built 1.4; stage D |
| `RequestForm.dc.html` | `request-web-form.png` | Request web form | Built 1.4; stage D |
| `DesktopRequestForm.dc.html` | `desktop-request-web-form.png` | Desktop · Request web form | Built 1.4; stage D |
| `RequestSent.dc.html` | `request-sent.png` | Request sent | Built 1.5; stage D; 2.3 |
| `DesktopRequestSent.dc.html` | `desktop-request-sent.png` | Desktop · Request sent | Built 1.5; stage D; 2.3 |
| `RequestReply.dc.html` | `request-reply-received.png` | Request reply received | Built 1.5; stage D; 2.3 |
| `DesktopRequestReply.dc.html` | `desktop-request-reply-received.png` | Desktop · Request reply received | Built 1.5; stage D; 2.3 |
| `RequestReported.dc.html` | `request-answer-reported.png` | Request answer reported | Built 1.5; stage D |
| `DesktopRequestReported.dc.html` | `desktop-request-answer-reported.png` | Desktop · Request answer reported | Built 1.5; stage D |
| `RequestFollowup.dc.html` | `request-follow-up.png` | Request follow-up | Built 1.5; stage D |
| `DesktopRequestFollowup.dc.html` | `desktop-request-follow-up.png` | Desktop · Request follow-up | Built 1.5; stage D |
| `NotMine.dc.html` | `not-mine.png` | Not mine | 1.8 |
| `DesktopNotMine.dc.html` | `desktop-not-mine.png` | Desktop · Not mine | 1.8 |
| `NotMineList.dc.html` | `not-mine-list.png` | Not mine list | 1.8 |
| `DesktopNotMineList.dc.html` | `desktop-not-mine-list.png` | Desktop · Not mine list | 1.8 |
| `ContactVerified.dc.html` | `contact-verified.png` | Contact verified | 1.9; 3A.8 |
| `DesktopContactVerified.dc.html` | `desktop-contact-verified.png` | Desktop · Contact verified | 1.9; 3A.8 |
| `ContactNone.dc.html` | `contact-none.png` | Contact none | 1.9 |
| `DesktopContactNone.dc.html` | `desktop-contact-none.png` | Desktop · Contact none | 1.9 |
| `ContactSearching.dc.html` | `contact-being-looked-for-3a.png` | Contact being looked for (3A) | 3A.7 |
| `DesktopContactSearching.dc.html` | `desktop-contact-being-looked-for-3a.png` | Desktop · Contact being looked for (3A) | 3A.7 |
| `ContactAdd.dc.html` | `contact-add-3a.png` | Contact add (3A) | 3A.7 |
| `DesktopContactAdd.dc.html` | `desktop-contact-add-3a.png` | Desktop · Contact add (3A) | 3A.7 |
| `ContactStale.dc.html` | `contact-stale-and-report-3a.png` | Contact stale and report (3A) | 3A.4, 3A.8 |
| `DesktopContactStale.dc.html` | `desktop-contact-stale-and-report-3a.png` | Desktop · Contact stale and report (3A) | 3A.4, 3A.8 |
| `CompanyList.dc.html` | `company-list-g3-10.png` | Company list (G3.10) | Built 1.2; stage D (audit G3.10) |
| `DesktopCompanyList.dc.html` | `desktop-company-list-g3-10.png` | Desktop · Company list (G3.10) | Built 1.2; stage D (audit G3.10) |

## Proposed boards (14), waiting for the owner's approval (2026-12-12)

Drawn from the existing boards for planned screens (roadmap D.6, batch 1). Fictional data only. Screenshots are not in
this pull request: this environment has no browser to take them. Take them with the usual sizes before approval is
recorded, or view the boards live as `README.md` says. Nothing here is built until the owner approves it.

| Source | Screen image | Screen | Roadmap |
| --- | --- | --- | --- |
| `KeepRecordsList.dc.html` | `keep-records-list-2-2.png` | Company list row, "May have to keep records" | 2.2 |
| `DesktopKeepRecordsList.dc.html` | `desktop-keep-records-list-2-2.png` | Desktop · Company list row, "May have to keep records" | 2.2 |
| `KeepRecordsDraft.dc.html` | `keep-records-draft-2-2.png` | Draft for a company that may have to keep records | 2.2 |
| `DesktopKeepRecordsDraft.dc.html` | `desktop-keep-records-draft-2-2.png` | Desktop · Draft for a company that may have to keep records | 2.2 |
| `LegalReasonReported.dc.html` | `request-legal-reason-reported-2-3.png` | Request · legal record-keeping reason reported | 2.3 |
| `DesktopLegalReasonReported.dc.html` | `desktop-request-legal-reason-reported-2-3.png` | Desktop · Request · legal record-keeping reason reported | 2.3 |
| `LegalPrivacy.dc.html` | `legal-privacy-5-1.png` | Privacy policy | 5.1 |
| `LegalTerms.dc.html` | `legal-terms-5-1.png` | Terms | 5.1 |
| `LegalGrievance.dc.html` | `legal-grievance-5-1.png` | Grievance contact | 5.1 |
| `PhoneLegalGrievance.dc.html` | `legal-grievance-phone-5-1.png` | Grievance contact, phone | 5.1 |
| `AdminSignIn.dc.html` | `admin-sign-in-3-1.png` | Admin · Sign in with Google | 3.1 |
| `AdminSignInSetup.dc.html` | `admin-sign-in-setup-3-1.png` | Admin · Set up the authenticator | 3.1 |
| `AdminSignInCode.dc.html` | `admin-sign-in-code-3-1.png` | Admin · Enter the code | 3.1 |
| `AdminStaff.dc.html` | `admin-staff-and-roles-3-1.png` | Admin · Staff and roles | 3.1 |

Notes:
- **2.2 wording.** The highlighted paragraph in the draft is proposed wording. It needs the owner's sign-off before it is
  sent (ADR 0007), and it becomes part of the approved draft hash.
- **2.3.** The reply screen already lists the outcome as "(planned)"; it drops the mark when 2.3 is built. No new board.
- **5.1.** Layout only. Each section says what it covers; the legal text is written and reviewed separately. The
  grievance officer's name, address and reply period are placeholders.
- **3.1.** The staff page adds "Staff and roles" to the admin sidebar. The role descriptions for operator and support
  describe 3.2 to 3.7, which are not built yet; today only owners have admin routes (ADR 0022).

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

## Differences in the built app (2026-12-05, ADR 0017)

| Boards | Built |
| --- | --- |
| Sample company names | "Sample ..." names |
| Home: invented money, risk and actions | Real receipt count, "Not available yet" for risk, actions from real companies; the alias action is sample |
| Home: no "Your data" control | A "Your data" button beside the inbox pill, so signing out is two taps |
| Company list | Also signals, first seen, self-serve link, filters, "Contact found" or "No contact yet", and checkboxes |
| Contact verified and none | Used for each real company; an unchecked contact says so and cannot be approved or sent to |
| Money | The real "May have a paid plan" list, then the board as a labelled sample |

## Planned screens with no board (roadmap D.6)

Drawn **before** the stage that builds them starts. Existing boards, including the admin ones, are not redrawn.

| Before | Screens with no board |
| --- | --- |
| Stage 1 remaining items | None: "Not mine" (1.8) and the contact and no-contact states (1.9) are drawn and approved |
| Stage 2 | "May have to keep records" row and draft (2.2) and outcome "Company cited a legal record-keeping reason" (2.3), both **proposed, waiting for approval**; Aadhaar map, phone and desktop (2.5); correct and merge companies (2.7); "Download my data" (2.9) |
| Stage 3 | Admin sign-in with second factor, and roles (3.1, **proposed, waiting for approval**); company edit form (3.3); content CMS (3.4); operations (3.5); performance (3.6); audit export (3.7) |
| Stage 3A | Contact review queue and demand queue (3A.3, 3A.1); coverage (3A.6); **"check due soon", the 180-day state** (3A.4). Already drawn and approved: no verified contact, being looked for, add a contact, stale, report a wrong contact |
| Stage 4 | In-app "Report a problem" entry (4.2); installable help centre prompt (4.6) |
| Stage 5 | Privacy policy, terms and grievance contact pages (5.1): **proposed, waiting for approval** |
| Stage 6 | Notification settings, web push opt-in, email layouts (6.1 to 6.3) |
| Stage 7 | Proof pack document and download (7.1) |
| Stage 8 | Bounced request for the user, and the admin task (8.1, 8.2) |
| Stage 9 | Reply reading consent and withdrawal (9.3); suggested label beside the user's answer (9.4); AI follow-up and contact suggestions where they show new states (9.6, 9.7) |
| Stage 10 | Methodology page (10.1); company claim, statement, correction, private view and admin review (10.4) |
| Portfolio site | Document pages for PRD, TRD and ADRs (PF.3); audit page (PF.4); board gallery (PF.5); results page (PF.8) |

Stages 2C and 11 add no screen without a board, apart from measures shown in Performance (3.6). Stage 12 adds none.

Screens **already built** that have no board (sign-in, empty states, draft results, request states, follow-up, "Your data",
deletion, offline and install) are not planned screens: D.5 draws them (`BOARD-UPDATES.md`, section 3).
