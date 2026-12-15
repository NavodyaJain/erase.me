# Roadmap

2026-11-29 · PRD 1.9. **Everything is in launch scope** (ADR 0010). **Launch requires every stage built and every PRD gate
met.** **The order is proposed**, not approved.

- **Phases** (PRD section 5) are validation gates: 0 Validate, 1 Thin slice, 2 Test users, 3 Decide.
- **Tracks** run on their own clock: the portfolio site (the project's main deliverable) and Phase 0.
- **Stages** are the build order. Existing numbers are **not renumbered**; new work has new labels (**D** design alignment,
  **3A** contacts intelligence), so labels do not always read in order. The order line and the overview table give the order.
- **D.1 comes first:** the audit of the existing screens is done before any new screen is built in the **user app**. The portfolio site
  (PF.1) does not wait for it. Work with no
  screen (for example the "Not mine" API) may start before it.
- **D and 3A run alongside stage 2.** Test users (2B) need D, 2A, item 2.2, admin items 3.1, 3.3, 3.5, 3.6 and 3.8, 3A, the
  legal pages (5.1) and Gate 0. They do **not** need the rest of stage 2: Money, Risk and the Aadhaar map continue while they
  test.
- Launch needs everything built. There is no stage 13: test users are stage 2B. No dates.

- **Screen rule (ADR 0014):** every item marked **[board]** starts from its board (`design/BOARDS.md`; drawn or fixed first if
  needed), shows board against built in its pull request, and is not done until it matches or the difference is recorded as an ADR.

Status: **Done** built and tested with fakes · **Partly** · **To do** · **Owner** a decision or manual task.

## Order (proposed)

**D.1 first** (audit of the existing screens, before any new user-app screen is built) → rest of the **1** build items (API work with
no screen, such as the "Not mine" API, may start now) → **Gate 1** → **rest of D, 2 and 3A side by side** (3A with 2.2 and
admin 3.1, 3.3, 3.5, 3.6, 3.8; 5.1 built early) → **2A** → **2B test users, Gate 2** → rest of 2, 2C, rest of 3, 4 to 11 →
**12** → **14: Gate 3, then launch**.
The F13 track and Phase 0 run alongside from the start; PF.1 does not wait for D.1.

## Overview

In proposed build order.

| Stage | What | Depends on | Gate it serves |
| --- | --- | --- | --- |
| **F13 track** | Portfolio site: the main deliverable | nothing to start; interview themes need P0.1; results need 14 | Gate 3 (where results are published) |
| **P0** | Phase 0 validate (owner) | nothing | **Gate 0**: blocks test users and any claim that the need is confirmed, not the build |
| **1** | Thin slice, made real | nothing | **Gate 1** |
| **D** | Design alignment; boards for planned screens (D.6) | D.1: screens already built (1.1 to 1.7), **before any new user-app screen**. Rest alongside 2 | needed for **Gate 2** |
| **2** | Value features: Money, Risk/KYC, Aadhaar map; data download | 1. Alongside D and 3A | only 2.2 is needed before test users (through 3.3) |
| 3 | Admin platform and CMS (3.1, 3.3, 3.5, 3.6, 3.8 before test users) | 1; 2.2 for 3.3 | needed for **Gate 2** (those items) |
| **3A** | Contacts intelligence. Alongside 2 | 3.3; 3.6 for coverage | needed for **Gate 2** |
| **2A** | Staging deployment, admin app included, both privacy reviews | Gate 1; 3.1, 3.8 and 3A for its last items | needed for **Gate 2** |
| **2B** | Test users | D, 2A, 2.2, 3.1, 3.3, 3.5, 3.6, 3.8, 3A, 5.1, Gate 0 | **Gate 2** |
| **2C** | Aliases and leak trace | 2B under way; inbound mail | - |
| 4 | Support | 3 | - |
| 5 | Consumer landing page (F10); privacy policy, terms, grievance contact | 5.1: nothing, **built early**. 5.2 to 5.4: 5.1 and 2 | 5.1 needed for **Gate 2** |
| 6 | Notifications | 1; 4 for ticket replies | - |
| 7 | Proof pack | 1 | - |
| 8 | Bounce detection | 1; 3 for the fix queue | - |
| 9 | AI service, drafting, classifier | Gate 1; 3 for review; privacy review before the classifier ships | Gate 3 (reply sorting) |
| 10 | Registry and methodology | 1, 3, 5, 8; legal review | - |
| 11 | Success metrics | 1 to 10 | Gates 2 and 3 |
| 12 | Hardening and production deployment, Hindi, breach process | 2A, 2C, D, 3 to 11, 3A | - |
| 14 | Results published, then launch | 2B, 9, 10, 12 | **Gate 3**, then launch |

## Portfolio site (F13) track

**The main deliverable of this project.** Starts now, alongside stage 1 and Phase 0. Static pages on product.erase.me, no
sign-in, no tracking. **It does not depend on admin, support or the app's staging deployment.**

| # | Item | Needs | Status |
| --- | --- | --- | --- |
| PF.1 | Static site: home, navigation, "sample data" labels, its own static hosting **[board]**. Does not wait for D.1 | - | To do |
| PF.2 | Pre-publish check of every document and image: no personal data, secrets, real company contacts or local paths. **Partly:** `pnpm check:publish` (`scripts/prepublish-check.mjs`) scans `docs/` for email addresses outside example domains, phone and identity numbers, secrets, local paths, and image metadata. It runs in CI. The board sources' sample addresses, and the board screenshots, use example.com addresses since 2026-12-14 | - | Partly |
| PF.3 | Publish what exists: PRD, TRD, ADRs | PF.1, PF.2 | To do |
| PF.4 | Publish the roadmap and the traceability audit | PF.1, PF.2 | To do |
| PF.5 | Fix the board wording first (`design/BOARD-UPDATES.md`, P1), **then** publish the boards (`design/BOARDS.md`) | PF.1, PF.2 | To do |
| PF.6 | Case study (first version) and build log, updated as the work goes | PF.1 | To do |
| PF.7 | Research page: interview themes, anonymised, quotes only with written consent | **P0.1** | To do |
| PF.8 | Results page: real numbers only, including failures | **Stage 14** | To do |
| PF.9 | Owner approves each publication | - | Owner |

## Phase 0 validate (owner actions)

**Gate 0: need confirmed in interviews.** Nothing is recorded yet. It does not block the build. **Until it is met, no test
users are invited and nothing, including the portfolio site, says the need is confirmed.**

| # | Action | Status |
| --- | --- | --- |
| P0.1 | Run 8 to 10 interviews; log each | Owner |
| P0.2 | Send 5 requests by hand from your own Gmail; log every reply | Owner |
| P0.3 | Verify DPDP wording and commencement dates. **Dates done** (Act and Rules, PRD section 13). **Citation paragraph and draft wording signed off by the owner on 2026-12-06 (1.10)**; the assistant did not check them against the official Act text (the official sites refused automated access, ADR 0020) | Done |
| P0.4 | Write down whether the need is confirmed, and on what evidence | Owner |

**Keep filled logs outside the repository.** Use codes, never names, email addresses, phone numbers, company contacts, ID
numbers, screenshots or pasted email text. Only anonymised themes may be committed or published, and quotes only with written
consent.

Interview log, one per interview:

```
Code: P__            Date:            Length (min):
Consent to take notes: yes / no       Consent to quote anonymously (written): yes / no
Age band: 18-24 / 25-35 / 36+         Gmail inboxes in use (number):
1. Last time you wondered who holds your data. What did you do?
2. Services signed up to that you no longer use (kinds only):
3. Ever asked a company to delete data? What happened?
4. Would you connect Gmail to find these? What would stop you?
5. Would you send a request from your own Gmail? What would you need to see first?
6. What would make this worth returning to?
Observed need:   strong / some / none      Why:
Themes (no personal details):
Short quote (only with consent):
```

Hand-sent request log, one per request:

```
Code: R__            Company code: C__    Category:
Channel: email / web form                 How the contact was found:
Date sent:                                Wording version:
Automatic reply: yes / no                 Date:
First reply from a person: date           Days to reply:
Reply came from the company's own domain: yes / no
Your reading: erased / refused / needs information / cited a legal record-keeping reason / no answer yet
Follow-up sent (day 30 or later): date    Result:
What was confusing or slow (no pasted email text):
```

## Stage 1: thin slice, made real

Depends on: nothing. **Boards first (D.6):** 1.8 and the contact states of 1.9 have no board; draw them before their screens.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 1.1 | Sign-in, up to 5 inboxes, consent, disconnect | F1 | - | Done |
| 1.2 | Header-only scan, company list, Likely/Possible, activity hints, Keep this | F2 | 1.1 | Done |
| 1.3 | Overview with built actions | F3 | 1.2 | Done |
| 1.4 | Drafts, review, approval by hash, gated send, web forms, own deletion page | F6 | 1.2 | Done (test sends) |
| 1.5 | Tracker, header-only reply checks, reported answers, day-30 follow-up | F7 | 1.4 | Done (real follow-ups off) |
| 1.6 | Your data, deletion, retention, purge | F15 | 1.1 | Done |
| 1.7 | Installable app and offline page | F14 | 1.1 | Partly (device checks in 2A) |
| 1.8 | "Not mine" **[board]** | F2-AC3 | 1.2. The API may start now; the web part waits for D.1 and its board (D.6) | Done |
| 1.9 | Real contacts through the directory: local catalog file, each with source and date. **No lender or broker until 2.2** **[board]** for the contact and no-contact states | F2, F6, ADR 0007 | Screens wait for D.1 and their boards (D.6) | Loader, states and screens done; owner checks each contact |
| 1.10 | Read the citation paragraph, then flip `STATUTE_CITATION.verified` (dates verified, PRD section 13); request wording reviewed; follow-up wording signed off. **Signed off by the owner on 2026-12-06:** `STATUTE_CITATION.verified` and `FOLLOWUP_WORDING.signedOff` are true in code; the paragraph is in every draft and in the approved hash (ADR 0020) | F6, F7 | P0.3 | Done |
| 1.11 | Turn on real sending for the owner only. **Built (ADR 0020):** `ALLOW_REAL_SEND` plus the account email on `REAL_SEND_ALLOWLIST`, a verified email contact, the exact approved hash and both wording gates; "Real send" banner; asks the owner to reconnect Gmail if the send permission is missing. **The owner switches it on after merge**, in the git-ignored `.env` | F6 | 1.9, 1.10 | Built; owner switch on after merge |
| 1.12 | **Gate 1:** a real send from your own inbox; full flow works, reply seen | §5 | 1.11 | To do |
| 1.13 | Scan again, last scanned and new since last scan; automatic rescan every 6, 12 or 24 hours or off (default 24), with a locked scheduler, back-off and a one-time notice (ADR 0019) | F2, TRD 6.5 | 1.1, 1.2 | Done |
| 1.14 | Web-form tracking: "I submitted this" records the date, status "Submitted by you (form)" under Waiting, header-only possible replies by sender domain for the person to confirm, a 30-day reminder (ADR 0018) | F6, F7 | 1.4, 1.5 | Done |

## Stage D: design alignment

Depends on: the screens already built (1.1 to 1.7). **D.1 goes first, before any new user-app screen is built.** The rest runs
alongside stage 2 and 3A. Does not block Gate 1. **Test users need it.** D.6 batches come before their stages.
Board source: `docs/design/source/*.dc.html`, which wins over `docs/design/screens` and any Figma file (`design/BOARDS.md`).
Screens: sign-in and Connect; Overview; Requests list and Review; request detail and tracking; Your data and deletion; app
shell and PWA screens.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| D.1 | **First.** Audit the existing screens against `docs/design/source`: side-by-side screenshots, list of differences, **severity** (blocks use / looks wrong / minor), **reason** (not built yet / built differently on purpose / board outdated per `design/BOARD-UPDATES.md`). Retaken on current `main` | ADR 0014 | 1.1 to 1.7. No new user-app screen starts before it is done | Done (`audit/DESIGN-ALIGNMENT.md`; other states in D.1b) |
| D.5 | Fix boards that are wrong or outdated, and draw boards for **built** screens that have none, **before** the screens (`design/BOARD-UPDATES.md`, P1 and P2; shared with PF.5). **Partly:** the account screens' boards and the Not mine page were corrected and approved (PR #17, ADR 0017); the other P1 and P2 items in `design/BOARD-UPDATES.md` remain | ADR 0014 | D.1 | Partly |
| D.2 | One pull request per screen group to fix the differences, with board and built screenshots **[board]** | PRD 4.5 | D.1, D.5 | Done for the built screens; stage D differences still "not built yet" belong to their items |
| D.3 | Standing rule in the PRD, the agents README and the pull request template | ADR 0014 | - | Done |
| D.4 | Screenshots attached to the pull request, never committed; working screenshots git-ignored | ADR 0014 | - | Partly (audit folders ignored) |
| D.6 | Draw boards for **planned** screens that have none, **before the stage that builds them starts** (list in `design/BOARDS.md`). Existing boards, including admin, are not redrawn. **Partly:** boards for the stage 1 screens (Not mine, the contact states) and for the 3A states (no verified contact, being looked for, add, stale, report) are drawn and approved; the list in `design/BOARDS.md` shows what is still to draw, starting with "check due soon" | ADR 0014 | per stage | Partly |

D is complete for test users when D.1 to D.5 are done and the D.6 boards for stages up to 3A exist.

## Stage 2: value features

Depends on: stage 1; new screens wait for D.1. Runs alongside D and 3A, and continues while test users run. Aliases (was 2.6) are stage 2C.
**Boards first (D.6):** 2.2, 2.3, 2.5, 2.7, 2.9.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2.1 | Money: subscriptions, yearly total, renewals, cancel links **[board]**. **Partly:** the real "May have a paid plan" list (companies that sent receipts, last seen, no amount) is on the Overview and the Money screen, beside a labelled sample board. Amounts, yearly total, renewals and cancel links are not built | F4 | 1.2 | Partly |
| 2.2 | "May have to keep records": second flag, reviewed wording, request allowed **[board]**. **Partly:** `companies.may_keep_records`, carried on company items and requests, and a draft paragraph that keeps the request allowed; the label wording is proposed and waits for the owner's sign-off (OPEN-QUESTIONS, 2026-12-15), and the screens wait for their boards | 4.3.4, F5, F6 | 1.10 | Partly |
| 2.3 | Outcome "Company cited a legal record-keeping reason" **[board]**. **Partly:** the back end is built (outcome `legal_reason_cited`, status `replied_legal_reason`, its own answer and never a refusal); the screen shows it when set, and offers it as a choice once its board is approved | F7, ADR 0011 | 1.5 | Partly |
| 2.4 | Risk and KYC: holdings, risk levels, screen **[board]** | F5 | 2.2 | To do |
| 2.5 | Aadhaar map: likely, you-said, confirmed, company-confirmed **[board]** | F5, ADR 0006 | 2.4 | To do |
| 2.7 | Correct and merge companies **[board]** | F2 | 1.8 | To do |
| 2.8 | Full overview: four numbers, ranked actions, navigation (the leak action arrives with 2C) **[board]** | F3 | 2.1, 2.4 | To do |
| 2.9 | "Download my data": the companies list and request history the app holds **[board]**. **Partly:** the back end is built (`GET /v1/me/export`: one JSON file built on demand, no ids, tokens, hashes or reply content, audited without content, limited per person, works while deletion is pending); the screen waits for its board | F15 | 1.2, 1.5 | Partly |

## Stage 2A: staging deployment

Depends on: Gate 1. Does not wait for the rest of stage 2. Needs no inbound mail. 2A.5 needs 3.1 and 3.8; 2A.6 needs 3A.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2A.1 | Staging: hosting, database with backups, secrets and key management, HTTPS and HSTS | TRD 8, 12 | 1.12 | To do |
| 2A.2 | Rate limits, logs and basic alerts, runbooks, dependency and secret scanning | TRD 8, 10 | 2A.1 | To do |
| 2A.3 | First privacy and security review, of the user app and API; threat model | §13 | 2A.1, 5.1 | To do |
| 2A.4 | Real-device app and sign-in checks, large-inbox scan, scan-cap message | F14-AC4, F2-AC1 | 2A.1 | To do |
| 2A.5 | Admin app on staging: its own host and sessions, second factor, IP allowlist | F11, TRD 5, 8.1 | 2A.1, 3.1, 3.8 | To do |
| 2A.6 | **Second privacy review**, once admin and contacts intelligence exist: admin access, discovery fetching, demand counts, user-added contacts | §13, ADR 0013 | 2A.5, 3.3, 3.5, 3.6, 3A | Owner |

## Stage 2B: test users

Depends on: **D**, **2A**, **2.2**, admin **3.1**, **3.3**, **3.5**, **3.6** and **3.8**, **3A**, the legal pages (**5.1**) and **Gate 0**.
Does **not** depend on the rest of stage 2 (including data download, 2.9) or on aliases (2C).

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2B.1 | Add Google test-mode users | F1 | D, 2A, 5.1, P0.4 | Owner |
| 2B.2 | Turn on real sending for test users, within the daily cap; contacts come from the directory (3A), verified | F6 | 2B.1, 1.10, 3A | Owner |
| 2B.3 | Invite 15 test users, observe, fix blockers; problems reported by email until stage 4 | §4.1, §5 | 2B.2 | To do |
| 2B.4 | **Gate 2:** most users send at least one request | §5 | 2B.3 | To do |

## Stage 2C: aliases and leak trace

Depends on: test users under way (2B.3); inbound mail on its own domain. Runs alongside stages 3 to 10.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2C.0 | **Owner:** buy the erase.me domain before stage 2C starts (aliases and inbound mail need it; the staging and static hosts in 2A and PF.1 use its subdomains) | F8 | - | Owner |
| 2C.1 | Aliases and leak trace, including the leak action on the overview **[board]** | F8, F3 | 2B.3, inbound mail, decision on what is kept | To do |

## Stage 3: admin platform and CMS

Depends on: stage 1; 2.2 for the retention flags. Before test users: 3.1, 3.3, 3.8, and 3.5 and 3.6 (3A's coverage view needs
them). 3.2, 3.4 and 3.7 may follow. **Boards first (D.6):** sign-in and roles, company edit, content CMS, operations,
performance, audit export.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 3.1 | Admin sign-in with 2FA, roles, audit log including views **[board]**. **Partly:** the back end is built (Google then a TOTP code, staff tables and cookie, owner/operator/support, audit log with views, first owner from the command line, ADR 0022); the screens wait for their boards | F11 | 1.1 | Partly |
| 3.2 | Users (masked, reveal, look up) **[board]**. **Partly:** the back end is built: look up by exact email, a masked user view, and an owner-only reveal for 10 minutes with a reason audited first; the screens wait for their boards | F11 | 3.1 | Partly |
| 3.3 | Directory CMS **[board]** | F11, ADR 0008 | 3.1, 2.2 | To do |
| 3.4 | Content CMS: templates and legal wording **[board]** | ADR 0008 | 3.1 | To do |
| 3.5 | Requests, overview, operations **[board]**. **Partly:** the back end is built (`GET /v1/admin/requests`, `overview`, `operations`; counts and states, no contact details or email content); the screens wait for their boards | F11 | 3.1 | Partly |
| 3.6 | Performance (first version; measures arrive in stage 11) **[board]** | F11 | 3.5 | To do |
| 3.7 | Audit log export **[board]**. **Partly:** the back end is built (`GET /v1/admin/audit/export`, owner only, CSV); the Export log button waits for the admin audit board | F11 | 3.1 | Partly |
| 3.8 | Admin IP allowlist, at the edge and in the API. **Partly:** the API part is built (`ADMIN_IP_ALLOWLIST`, `TRUST_PROXY_HOPS`, ADR 0022); the edge part is in 2A.5 | F11, TRD 8.1 | 3.1 | Partly |

## Stage 3A: contacts intelligence

Depends on: 3.3 (directory CMS); 3.6 for the coverage view. Runs alongside stage 2. **Boards first (D.6):** every screen
below. **Test users (2B) wait for this stage**: a user outside the
hand-added list cannot send without it. Principle: users never have to find company contacts themselves (ADR 0013).
Rules: nothing is used for sending without a source URL and a verified date; admin never sends requests or follow-ups;
discovery retrieves with citations, and stage 9 builds on that retrieval.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 3A.4 | Directory statuses `verified`, `auto_found`, `user_added`, `unknown`, `stale` (`bounced` stays). Check due at **180 days**; `stale` at **365 days**, which **blocks sending** until re-checked. Boards still to draw: "check due soon" (D.6). **Partly:** `verified`, `auto_found` and `bounced` exist for the local contacts file (1.9); a checked contact is flagged at 180 days and blocked at 365; an `auto_found` contact is never approved or sent to. `user_added`, `unknown` and the admin directory (3.3) are not built | F6, F11 | 3.3 | Partly |
| 3A.1 | Demand queue: domain and count only, no personal data; **what people see**: counts under 5 show as "fewer than 5" with the domain hidden. Personal-looking domains skipped. **Done:** the daily `contact-demand` task and `GET /v1/admin/contacts/demand`; the admin screen comes with the directory CMS (3.3) | F2 | 3.3 | Done |
| 3A.2 | Rule-based discovery for **every** queued domain, public company sites only (privacy, grievance, rights pages), keeping source URL and snippet; safe fetching; personal-looking domains skipped. **Done:** the hourly `contact-discovery` task, off until `CONTACT_DISCOVERY_ENABLED=true`; it obeys robots.txt and stores finds as `auto_found` for review (`GET /v1/admin/contacts/found`), never as a contact that can be sent to | F6, TRD 8.5 | 3A.1, 3A.4 | Done |
| 3A.3 | Admin review queue: approve, edit, reject **[board]** | F11 | 3A.2, 3.1 | To do |
| 3A.7 | No verified contact: it is being looked for, what happens next, add a contact you found (stays `user_added` until reviewed) **[board]** | F6 | 3A.4, 3A.3 | To do |
| 3A.8 | "Report a wrong contact" **[board]** | F6, F11 | 3A.3 | To do |
| 3A.5 | Feedback loop from replies, user-added contacts and reports; **bounces join when 8.1 is built** (does not hold up 2B) | F6, F11 | 3A.3, 3A.7; 8.1 for bounces | To do |
| 3A.6 | Coverage view in admin Performance: top missing companies, share of user companies with a verified contact **[board]** | F11 | 3A.1, 3.6 | To do |

## Stage 4: support

Depends on: stage 3. **Boards first (D.6):** in-app "Report a problem", help centre install prompt.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 4.1 | Help centre pages (static Markdown) with search **[board]** | F12 | - | To do |
| 4.2 | "Report a problem" and My tickets **[board]** | F12 | 3.1 | To do |
| 4.3 | Admin support inbox **[board]** | F11, F12 | 3.1, 4.2 | To do |
| 4.4 | Guides listing **[board]** | F12 | 4.1 | To do |
| 4.5 | Saved replies in the support inbox **[board]** | F11 | 4.3 | To do |
| 4.6 | Installable help centre **[board]** | F14 | 4.1 | To do |

## Stage 5: consumer landing page and legal pages

Depends on: 5.1 on nothing; 5.2 on 5.1 and stage 2. **5.1 is built early**, alongside stages 1 and 2. **Boards first (D.6):** the legal pages.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 5.1 | Privacy policy, terms, grievance contact for Erase.me. **Built early: needed before 2A.3 and test users** **[board]** | §13 | - | To do |
| 5.2 | Consumer landing page; leaderboard shows labelled sample data until stage 10 **[board]** | F10 | 5.1, stage 2 | To do |
| 5.3 | Landing "See it work" demo, four steps, sample data **[board]** | F10 | 5.2 | To do |
| 5.4 | Landing FAQ and privacy section **[board]** | F10 | 5.2 | To do |

## Stage 6: notifications

**Boards first (D.6):** settings, push opt-in, email layouts.
Depends on: stage 1; stage 4 for ticket replies.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 6.1 | Email notices with no personal content | F14, F7 | 1.5, 2A | To do |
| 6.2 | Ticket reply emails | F12 | 6.1, 4.2 | To do |
| 6.3 | Web push, opt-in **[board]** | F14 | 6.1 | To do |

## Stage 7: proof pack

**Boards first (D.6):** the proof pack.
Depends on: stage 1.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 7.1 | Proof pack PDF for any sent request **[board]**. **Partly:** `GET /v1/requests/{id}/proof-pack` returns the PDF (request, approved draft hash, timeline, replies and outcome, no email bodies); the download button waits for its board | F7-AC3 | 1.5 | Partly |

## Stage 8: bounce detection

**Boards first (D.6):** bounced request and admin task.
Depends on: stage 1; stage 3 for the fix queue; its result feeds 3A.5.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 8.1 | Detect bounces, mark the request and the contact; feed 3A.5. **Back end done (ADR 0021):** found from headers by the reply check, the request moves to `bounced` and the contact is flagged; the bounce screen state waits for its board (D.6), and the feed into 3A.5 waits for 3A | F6, F7 | 1.5 | Partly |
| 8.2 | Admin task for a bounced or unknown contact **[board]** | F6-AC4, F11 | 8.1, 3.3 | To do |

## Stage 9: AI service, drafting and classifier

**Boards first (D.6):** reply consent, suggested label, AI suggestion states.
Depends on: **Gate 1** (it may start then, alongside everything else, including test users); stage 3 for the review queue.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 9.1 | Service, extraction, RAG with citations, agent loop, read-only Gmail MCP only (ADR 0015), evals; extends the cited retrieval of 3A.2 | §1.2, TRD 7 | 1.12 | To do |
| 9.2 | AI drafting behind the same wording gates | F6 | 9.1, 3.4 | To do |
| 9.3 | Separate opt-in consent to read replies, with withdrawal **[board]** | F7, ADR 0012 | 1.5 | To do |
| 9.4 | Classifier: reply text in memory only, never stored, only on the user's sent requests; low confidence reviewed in admin | F7, F11 | 9.1, 9.3, 3.5 | To do |
| 9.5 | **Privacy review before the classifier ships**, including the model provider's retention terms | ADR 0012 | 9.3, 9.4 | Owner |
| 9.6 | AI follow-up drafting behind the follow-up wording gate **[board]** | F7, TRD 7.2 | 9.1, 3.4 | To do |
| 9.7 | AI contact finding: suggestions only from retrieved passages, into the 3A review queue **[board]** | F6, TRD 7.2 | 9.1, 3A.3 | To do |

## Stage 10: registry and methodology

**Boards first (D.6):** methodology page; company claim, statement, correction, private view, admin review.
Depends on: stages 1, 3, 5 and 8; legal review.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 10.1 | Methodology, versioned: evidence rule (automatic replies excluded). **Partly:** version 1 is in code (`modules/registry/methodology.ts`): thresholds, the evidence rule as one function that places every sent request in one category, and the public `GET /v1/registry/methodology`; the methodology page waits for its board and the legal review (10.5) | F9b, ADR 0011 | 1.5, 8.1 | Partly |
| 10.2 | Stats job and public endpoints: "reported by users", sample size, dates; nothing for a company with fewer than 10 requests in total, including the legal record-keeping label. **Partly:** `registry_stats`, the hourly `refresh-registry` job and the public `GET /v1/registry/leaderboard` and `GET /v1/registry/companies/{slug}` are built; a company below the thresholds shows no number; the sort definitions wait for the owner's sign-off | F9 | 10.1, 2.3 | Partly |
| 10.3 | Registry screens and landing leaderboard; add "honored" to the wording lint **[board]** | F9, F10 | 10.2, 5.2 | To do |
| 10.4 | Company statements, corrections, admin review, and whether companies get a private view of their own record before it is public (PRD open question 7) **[board]** | F9b, F11 | 10.2, 3.1 | To do |
| 10.5 | Legal review before public | F9b | 10.1 to 10.4 | Owner |

## Stage 11: success metrics

Depends on: stages 1 to 10. Gate 2 can be counted with `pnpm --filter @erase/api metrics <from> <to>` (11.1).

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 11.1 | Measures and report, no personal data. **Partly:** the seven measures are counted from request records (`GET /v1/admin/metrics`, owner only, and `pnpm --filter @erase/api metrics` for a table); the definitions in OPEN-QUESTIONS need the owner's sign-off | §10 | - | Partly |
| 11.2 | Show them in admin Performance **[board]** | F11 | 11.1, 3.6 | To do |

## Stage 12: hardening and production deployment

Depends on: stages 2A, 2C, 3A and D, and stages 3 to 11.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 12.1 | Hindi, **after the English wording is final** | §9 | 3.4 | To do |
| 12.2 | Production deployment, restore drills, monitoring, move jobs to workers | TRD 8, 10, 12 | 2A | To do |
| 12.3 | Full privacy and security review, accessibility, Lighthouse | §13, F14 | 12.2 | To do |
| 12.4 | Start Google verification for public launch | TRD 6.6 | 12.2, 5.1 | Owner |
| 12.5 | Breach process and contact, documented and rehearsed | TRD 8.4 | 12.2 | To do |
| 12.6 | Gmail push notifications (Pub/Sub) beside polling | TRD 6.5 | 12.2 | To do |

## Stage 14: results published, then launch

Depends on: stages 2B, 9, 10 and 12.

| # | Item | Ref | Status |
| --- | --- | --- | --- |
| 14.1 | 50+ real requests, replies recorded and sorted (by the classifier only where users opted in; otherwise by their own reports) | §4.1.2 | To do |
| 14.2 | **Gate 3:** day-30 follow-ups, reply sorting and results published on product.erase.me (PF.8) | §5, F13 | To do |
| 14.3 | Google verification complete; legal sign-off | TRD 6.6, F9b | Owner |
| 14.4 | **Launch:** every stage built and every gate met | ADR 0010 | To do |

The registry may launch showing "Not enough requests yet": a company needs 10 or more requests in total.

## Where the build stands

2026-12-06. **Stage 1 is built and is waiting on the owner for Gate 1.** Done: sign-in and inboxes, the header-only scan,
Overview, drafts and approval by hash, the tracker with day-30 follow-ups, Your data and deletion, "Not mine" (1.8), scan
again and automatic rescan (1.13, ADR 0019), and web-form tracking (1.14, ADR 0018). The local contacts loader, its
states and screens are done (1.9): the contacts in the owner's local file are all `auto_found`, so each needs the owner's check against its
company page before it can be approved or sent to. The wording was signed off on 2026-12-06 (1.10), and real sending for
the owner's account is built (1.11, ADR 0020) and off until the owner switches it on in `.env`. **Gate 1 (1.12) is next: one
real request, to Coursera, from the owner's own inbox.**

**Stage D has started.** D.1 and D.1b are done; the built screens were rebuilt from the boards (ADR 0017), with labelled
sample data for what is not built (Money amounts, Exposure, Aliases, Registry and the contact states still to come); the
account boards were corrected (PR #17). D.5 and D.6 are partly done. The portfolio-site pages, landing page and help
centre are generated from their boards, but nothing is published and the pre-publish check (PF.2) is not done. Phase 0
(interviews, hand-sent requests) is the owner's, and Gate 0 is not met. Stage 2 has begun only with the real "May have a
paid plan" list (2.1, partly); stage 3 has its admin back end (3.1, 3.2, 3.5, 3.7, 3.8, screens waiting for boards), stage 3A has the demand queue and
discovery (3A.1, 3A.2) and the status rules (3A.4, partly), and the proof pack (7.1), bounce detection (8.1) and registry stats (10.2) have back ends; stages 2A, 4 to 6, 9,
11, 12 and 14 have not started.

**Owner tasks open:** check the contacts in the local file (1.9); switch on real sending and run Gate 1 (1.11, 1.12); Phase 0 (P0.1,
P0.2, P0.4); approve each publication (PF.9); buy the erase.me domain before stage 2C (2C.0).

## Coverage

F1: 1.1, 2B.1 · F2: 1.2, 1.8, 2.7, 3A.1 · F3: 1.3, 2.8, 2C.1 · F4: 2.1 · F5: 2.2, 2.4, 2.5 ·
F6: 1.4, 1.9, 2.2, 2B.2, 3A.2, 3A.4, 3A.5, 3A.7, 3A.8, 8.2, 9.2, 9.7 · F7: 1.5, 2.3, 7.1, 8.1, 9.3 to 9.6 · F8: 2C.1 ·
F9: 10.2, 10.3 · F9b: 10.1, 10.4, 10.5 · F10: 5.2 to 5.4 · F11: 3.1 to 3.8, 3A.3, 3A.6, 4.3, 4.5, 11.2 ·
F12: 4.1 to 4.6, 6.2 · F13: PF.1 to PF.9, 14.2 · F14: 1.7, 2A.4, 4.6, 6.1, 6.3, 12.3 · F15: 1.6, 2.9 ·
Design rule (PRD 4.5): D.1 to D.6 and every **[board]** item · Privacy and security (§13, TRD 8): 2A.3, 2A.5, 2A.6, 9.5, 12.3,
12.5 · Gmail push: 12.6

## Open points about this order

1. Test users start without in-app support (stage 4) or bounce detection (stage 8): problems and bounced mail are handled by
   hand.
2. The registry follows the AI service in order, but its evidence rule needs no classifier.
