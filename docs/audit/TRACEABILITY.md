# Erase.me traceability audit

Date 2026-11-29 · Branch `main` at `7b04bac` (merge of PR #4) · Read-only: no code, PRD, TRD or board was changed.

Sources of truth: `docs/product/PRD.md`, `docs/architecture/TRD.md`, `docs/design/` (34 boards).

**Update 2026-11-29 (Stage 0, merged as PR #5, `ce40a0b`):** the rows for five fixed items were updated: draft grammar, `no_reply`, company list refresh during a scan, the "Sent." confirmation, and the links between Requests and Review. The summary counts were adjusted to match. All other rows, and the screenshots, describe `7b04bac`. The screenshot folders (`app/`, `boards/`, `side-by-side/`) are local only and not in git.

## How this was checked
- Every board was screenshotted with a copy of `scripts/screenshot-boards.mjs` that writes to `docs/audit/boards/` (the script as committed would overwrite `docs/design/screens/`).
- 23 real app screens were captured at 1440px and 320px from a production build, against the e2e API (fake Google and Gmail, fictional data): `docs/audit/app/`.
- Side by side: `docs/audit/side-by-side/` (34 boards, plus 16 app screens with no board).
- Code and tests were read. **Tests were not re-run for this audit.** The last full run, on the content merged by PR #4, passed: API 807, web 186, API client 53, UI 12, scripts 5, e2e 28.
- In full-page screenshots the phone tab bar appears part-way down the page. That is the capture of a fixed bar, not an app fault.

**Status:** Met · Partly · Not met · Not built. "Met" means code and a test or a screenshot support it; where something was not observed on real services it says so.
**Class:** Intentional (with reason) · Bug · Not built yet · Doc out of date (board or PRD) · Unverified · "-" when met with no difference.
**Size** of the work to close the gap: S (up to a day), M (days), L (a week or more).

**Paths:** `api/` = `services/api/src/modules/`, `web/` = `apps/web/src/`, `wt/` = `apps/web/test/`, `e2e/` = `apps/web/e2e/`.
**Boards:** Connect = `01-connect-inboxes`, Home = `02-home`, Approve = `05-approve-requests`, Tracker = `06-request-tracker`; "D-" = the desktop board.

## Summary counts

| Status | Acceptance criteria | Feature and rule rows | All matrix rows | Outside F-numbers |
| --- | --- | --- | --- | --- |
| Met | 15 | 12 | 27 | 3 |
| Partly | 5 | 9 | 14 | 2 |
| Not met | 2 | 0 | 2 | 4 |
| Not built | 12 | 13 | 25 | 5 |
| **Total** | **34** | **34** | **68** | **14** |

**Why the 41 matrix rows that are not "Met" fall short** (first class listed): Not built yet 32, Unverified 5, Bug 0, Intentional 3, Doc out of date 1.
**Size of those gaps:** S 16, M 13, L 12.
**"Met" rows that still differ from a board or the PRD:** 6.

## Matrix: PRD features and acceptance criteria

| F-id / AC | Requirement | Board(s) | Code and tests | Status | Difference from PRD or board | Class | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Google sign-in; separate consent per inbox; test-mode allow-list | Connect, D-Connect | `api/auth/auth.service.ts`, `api/gmail/inbox.service.ts`, `web/components/ConnectScreen.tsx`; `auth.integration.test.ts`, `gmail.integration.test.ts`, `wt/connect.test.tsx` | Met | Boards say "Read-only access"; the app also asks to send and says so. Board's "Step 1 of 2", "What we will show first" and Workspace note are absent. Allow-list is a Google console setting (not in code, not checked) | Intentional (honest consent); boards out of date | S |
| F1-AC1 | Sign in and connect in under 2 minutes | Connect | `e2e/happy-path.spec.ts` | Partly | Flow works with fakes; never timed with real Google | Unverified | S |
| F1-AC2 | Consent panel before Google's screen | Connect | `web/components/ConsentPanel.tsx`; `wt/connect.test.tsx` | Met | Adds "What we use later" (send) | - | - |
| F1-AC3 | Disconnect revokes and stops all calls | Connect | `api/gmail/inbox.service.ts`; `gmail.integration.test.ts` | Met | If Google is unreachable the inbox is still disconnected and the person told | - | - |
| F1-AC4 | Up to 5 inboxes | Connect | `inbox.service.ts`; `gmail.integration.test.ts` | Met | - | - | - |
| F2 stories | Live scan and a growing company list | Connect, Home | `api/gmail/scan.service.ts`, `web/lib/hooks.ts`, `web/components/OverviewScreen.tsx`; `wt/stabilise.test.tsx` | Met | Fixed in Stage 0: the list is re-read while a scan runs and when it ends | - | - |
| F2 stories | Correct a wrong company, merge duplicates | none | none (TRD `PATCH /v1/companies/{id}` absent) | Not built | No control or endpoint | Not built yet | M |
| F2 rules | Header-only detection; canonical record; resumable; category set | - | `api/gmail/detection-rules.ts`, `signals.ts`, `api/companies/catalog.ts`; `scan-detection.integration.test.ts` | Partly | Categories add `account_provider` and `games`. Unknown domains become placeholder companies with no contact | Doc out of date | S |
| F2-AC1 | 10-year inbox scans in the background, progress streams, UI never blocks | Connect, D-Connect | `scan.service.ts`, `jobs/queue.ts`; `gmail.integration.test.ts` | Partly | Background and resumable; progress by polling. Not tried on a real 10-year inbox. A 50,000-message cap is only logged, never shown to the person | Unverified | M |
| F2-AC2 | Rescan creates no duplicates | - | `gmail.repository.ts`; `gmail.integration.test.ts` | Met | - | - | - |
| F2-AC3 | "Not mine" excludes a company everywhere | none | exclusion logic in `detections.ts`, `request-guards.ts`; no route or UI | Not met | The status is honoured but nobody can set it | Not built yet | S |
| F2-AC4 | No body or full subject stored | - | `gmail.client.ts`; `db/migrations.integration.test.ts` | Met | Subject headers are read in passing, never stored | - | - |
| F3 | Four numbers and ranked "Do this next"; phone and desktop | Home, D-Overview | `web/components/OverviewScreen.tsx`, `web/lib/tracking.ts`; `wt/overview.test.tsx`, `tracker.test.tsx`, `tracking.test.ts` | Partly | Money and Risk say "Not available yet". No renewals, high-risk or leak actions; adds reconnect and follow-ups. No headline count, inbox pill, request progress card, KYC panel or subscriptions table | Intentional (F4, F5, F8 deferred); PRD out of date on ranking | M |
| F3-AC1 | Every number links to its detail | Home | `OverviewScreen.tsx`; `wt/tracker.test.tsx` | Partly | Companies jumps to the list, Control to Requests; Money and Risk have no number or link | Not built yet | S |
| F3-AC2 | Empty states for every card | Home | `OverviewScreen.tsx`; `wt/overview.test.tsx` | Met | Screenshot `overview-empty` | - | - |
| F4 | Subscriptions, yearly total, renewals, cancel links | Money, D-Money, Home | `api/money/` empty | Not built | Whole screen | Not built yet (deferred) | L |
| F4-AC1 | Yearly total with method shown | Money | none | Not built | - | Not built yet | M |
| F4-AC2 | "Looks unused" chip with explanation | Money | none for subscriptions | Not built | A "Looks unused" hint exists for companies (365 days), which is a different rule | Not built yet | S |
| F5 | Who likely holds Aadhaar, PAN, selfie, statements; risk levels (basic version listed for Phase 1) | KYC, D-KYC | `api/kyc/` empty; `risk_level` and `holds_hint` columns only | Not built | No document inference, risk levels or screen | Not built yet | L |
| F5-AC1 | Never state a company "has" a document | KYC | wording lint | Not built | No screen shows documents, so nothing to breach | Not built yet | S |
| F5-AC2 | Must keep never shows "will delete" | KYC, Approve | `request-guards.ts`; `wt/overview.test.tsx`, `copy.test.ts` | Met | Behaviour differs: PRD allows the request with "May have to keep records"; the app offers none, and "must keep" means "needed to keep the account working" | Intentional (recorded in OPEN-QUESTIONS); PRD and boards out of date. 2026-12-15: the separate "May have to keep records" flag now exists (2.2) and keeps the request allowed; its wording waits for the owner's sign-off | S |
| F6 rules (drafting) | Draft by the AI service, grounded in DPDP, with identity, contact and likely data | Approve | `api/requests/draft-template.ts`; `draft-template.test.ts` | Partly | Fixed template; no AI service, retrieval or citations | Not built yet | L |
| F6 rules (wording) | Hedged, correct draft of what the company holds | Approve | `draft-template.ts`; `draft-template.test.ts`, `followup-template.test.ts` | Met | Fixed in Stage 0: company "likely holds" or "may hold", you "likely hold" or "may hold". Drafts saved before the fix keep their text | - | - |
| F6 rules (statute) | Cite the section, ask for confirmation within 30 days | Approve, D-Requests | `draft-citation.ts`, `draft-template.ts` | Partly | Citation sits behind an `[OPEN]` line until verified; 30 days is a hope, not a demand | Intentional (OPEN-QUESTIONS, 2026-11-22); PRD, TRD 7.5 and boards out of date | S |
| F6 rules (review) | See To, Subject, Body; deliberate send; batch with each draft seen | Approve, D-Requests | `web/components/ReviewScreen.tsx`; `wt/requests.test.tsx` | Met | No risk order, pre-ticked rows, Skip or side panel; web-form companies listed separately | Intentional (no risk data); boards out of date | S |
| F6 rules (identity) | Name and inbox email only; no ID numbers | - | `draft-safety.ts`; `draft-safety.test.ts` | Met | - | - | - |
| F6 rules (thread) | Send from Gmail into a labelled thread | - | `http-gmail-sender.ts` | Partly | No label (needs a scope not requested); tracked by thread id. Real sending is off and has not been exercised against Gmail | Intentional; PRD out of date (TRD updated) | S |
| F6 rules (bounce) | Detect bounces; flag the contact in admin | D-Requests, Admin | `bounced` status and guard exist; nothing sets them | Not built | - | Not built yet | M |
| F6-AC1 | No send without a recorded approval | Approve | `requests.service.ts`, migrations 0002 and 0013; `requests.integration.test.ts` | Met | Also enforced by database triggers | - | - |
| F6-AC2 | Edit changes the hash and needs new approval | Approve | `draft-hash.ts`; `requests.integration.test.ts` | Met | - | - | - |
| F6-AC3 | Shows Sent within 10 seconds, thread id stored | Tracker | `requests.service.ts`; `e2e/happy-path.spec.ts` | Met | Synchronous; with the fake sender. Not timed | - | - |
| F6-AC4 | Unknown contact blocks and explains; admin gets a task | Admin | `request-guards.ts`; `e2e/edge-cases.spec.ts` | Partly | Blocked with the reason; no admin task | Not built yet | M |
| F6 (send feedback) | The person is told the send worked | none | `web/components/RequestDetail.tsx`; `wt/stabilise.test.tsx` | Met | Fixed in Stage 0: "Sent." stays after the approve card has gone | - | - |
| F7 stories | See each request's progress; be prompted | Tracker, D-Requests | `web/components/RequestsList.tsx`, `RequestDetail.tsx`; `wt/request-tracking.test.tsx`, `wt/stabilise.test.tsx`, `e2e/tracking.spec.ts` | Partly | In-app prompts only; no email or push. Fixed in Stage 0: the list links to "Review and send" and a request page links back to the list | Not built yet (notices) | M |
| F7 rules (states) | State machine, `no_reply` on the follow-up day, `bounced` | Tracker | `state-machine.ts`, `followups.service.ts`; `state-machine.test.ts`, `followups.integration.test.ts` | Partly | Fixed in Stage 0: `no_reply` is set on the follow-up day even when a follow-up is blocked or off. `bounced` is never set | Not built yet (bounce) | M |
| F7 rules (replies) | Replies from headers only; automatic replies labelled | Tracker | `api/tracker/reply-poller.ts`; `reply-poller.integration.test.ts` | Met | Stricter than PRD: reply text is never fetched | - | - |
| F7 rules (outcome) | The person sets the outcome; shown "Reported by you" | Tracker | `outcomes.ts`, `web/components/TrackingPanels.tsx`; `outcomes.integration.test.ts` | Met | The list and filters say "Reported erased"; boards say "Deleted" | Intentional (a report, not a fact); boards out of date | - |
| F7 rules (classify) | AI labels replies; low confidence goes to admin review | Admin | `reply_labels` table only | Not built | Phase 3 | Not built yet | L |
| F7 rules (follow-up) | "Follow up?" at day 30, hedged draft, same approval, one only | Tracker | `followups.service.ts`, `FollowupPanel.tsx`; `followups.integration.test.ts`, `e2e/tracking.spec.ts` | Met | Real follow-ups stay off until the wording is signed off. Board offers "Chase now" at day 21 | Intentional; boards out of date | - |
| F7-AC1 | Status changes are append-only events with actor and time | - | `requests.repository.ts`, `tracker.repository.ts`; `migrations.integration.test.ts` | Met | The purge removes events when an account is deleted | - | - |
| F7-AC2 | Follow-up job idempotent, at least daily | - | `start.ts` (hourly), `followups.service.ts`; `followups.integration.test.ts` | Met | Runs inside the API process only | - | - |
| F7-AC3 | Proof pack PDF for any sent request | Tracker, D-Requests | `api/requests/proof-pack.ts`, `api/requests/pdf.ts`, `GET /v1/requests/{id}/proof-pack`; `proof-pack.test.ts`, `proof-pack.integration.test.ts`, `pdf.test.ts` | Partly | Back end built (7.1, 2026-12-15); the board's "Download proof pack" button is not built. Standard PDF fonts: characters they lack are replaced (OPEN-QUESTIONS) | Screen waits for the button | S |
| F8 | Aliases and leak trace | Leak, D-Aliases | `api/aliases/` empty | Not built | Boards also say "leaked" as fact | Not built yet (later bet); boards out of date | L |
| F9 | Registry: replies in, honored, never replies | Registry, D-Registry, Landing | `modules/registry/` (stats job, leaderboard and company endpoints) | Partly | The API is built; the screens are not | Screens wait for their boards (10.3); real numbers need 10+ requests per company | L |
| F9-AC1 | No percentage under 10 requests | Registry | `registry.service.ts`; `registry.integration.test.ts`, `contract.integration.test.ts` | Partly | The API shows no number below the thresholds; no screen yet | Screens (10.3) | S |
| F9-AC3 | A reported answer needs a detected company reply | Registry | `methodology.ts` `classifyRequest`; `methodology.test.ts`, `registry.integration.test.ts` | Met | Holds for the API | - | - |
| F9-AC2 | Public API never returns per-request data | Registry | `registry.repository.ts` (counts only), `RegistryCompany` schema; `registry.integration.test.ts` | Met | Holds for the API | - | - |
| F9b | Methodology, neutral labels, right of reply, corrections | Registry, Admin | none | Not built | - | Not built yet | L |
| F9b-AC1 | No "compliant", "violating", "illegal" in UI or API | all | `scripts/lint-banned-words.mjs`, `wt/copy.test.ts` | Met | Holds for what exists | - | - |
| F9b-AC2 | Every rate shows sample size and dates | Registry | `basedOn`, `from`, `to` on every record; `registry.integration.test.ts` | Partly | The API carries them; no screen yet | Screens (10.3) | S |
| F9b-AC3 | Methodology page linked everywhere, versioned | Registry, Landing | `GET /v1/registry/methodology`, `modules/registry/methodology.ts` | Partly | The versioned methodology is served; the page is not built | Page waits for its board and legal review | M |
| F9b-AC4 | Statements and corrections visible to admins, recompute | Admin | none | Not built | - | Not built yet | L |
| F10 | Landing page with demo, leaderboard, privacy, FAQ | landing-page | `web/app/page.tsx` is sign-in only | Not built | Board also says "leaked", "holds your data", "Read-only" | Not built yet; board out of date | L |
| F10 AC | Accessibility 95+; works without animation | landing-page | none | Not built | - | Not built yet | S |
| F11 | Admin: overview, requests, tickets, companies, users, lookup, audit; SSO, 2FA, roles, masking | 8 admin boards | `api/admin/*`: sign-in with 2FA, roles, audit (3.1, ADR 0022); users with masking, look up and reveal (3.2); requests, overview, operations (3.5); `admin.integration.test.ts`. `apps/admin` is a README only | Partly | Back end for 3.1, 3.2, 3.5, 3.7, 3.8; no admin screens; tickets and companies not built | Screens wait for boards | L |
| F11 audit | Every view and change logged; append-only; exportable | admin-audit-log | `api/audit/audit.repository.ts` | Partly | Changes by people and jobs are written, append-only. Admin views are logged (3.1) and the log exports as CSV (3.7, back end); no screen yet | Not built yet | M |
| F12 | Help home, article, guides, raise and follow tickets | 5 support boards | `apps/support` is a README only | Not built | - | Not built yet | L |
| F12 AC | Ticket visible only to author and authorised roles | support-my-tickets | none | Not built | - | Not built yet | M |
| F13 | Product site: home, roadmap, research, case study, build log | 5 product boards | `apps/product` has empty content folders; `scripts/prepublish-check.mjs` (PF.2) | Not built | Gate of Phase 3 is "results published" here | Not built yet | L |
| F14 rules (manifest) | Installable, name, colours, icons | none (no PWA boards) | `web/app/manifest.ts`; `wt/pwa.test.tsx`, `e2e/pwa.spec.ts` | Met | Adds portrait orientation | - | - |
| F14 rules (cache) | Cache static shell only; clear on logout | - | `apps/web/public/sw.js`, `web/lib/session.ts`; `wt/sw.test.ts` | Met | The public offline page is kept after sign-out | Intentional (AC2 with AC3); PRD wording out of date | S |
| F14 rules (iPhone) | Install hint, at most every 30 days | - | `web/components/PwaChrome.tsx`; `wt/pwa.test.tsx` | Met | - | - | - |
| F14 rules (notify) | Email always; optional web push | - | none | Not built | No notification of any kind | Not built yet | M |
| F14 rules (standalone auth) | Sign-in works installed, with browser fallback | - | `web/components/SignIn.tsx` | Partly | Fallback exists; not tried on devices | Unverified | S |
| F14-AC1 | Lighthouse PWA checks pass | - | manifest and worker tests | Partly | No Lighthouse run in the repo or CI | Unverified | S |
| F14-AC2 | Offline screen with no personal data | none | `sw.js`; `wt/sw.test.ts`, `e2e/pwa.spec.ts`, `e2e/edge-cases.spec.ts` | Met | Screenshot `offline` | - | - |
| F14-AC3 | Nothing personal stored after logout | - | `session.ts`, `sw.js`; `e2e/edge-cases.spec.ts` | Met | - | - | - |
| F14-AC4 | Works installed on a real Android phone and iPhone | - | none | Not met | Manual check never done | Unverified | S |
| F14-AC5 | Push carries no personal data | - | none | Not built | No push | Not built yet | S |

## Requirements added after the audit (2026-11-29, PRD 1.8)

Not part of the summary counts above. Checked by reading the code on `main`; nothing new was run.

| F-id / AC | Requirement | Board(s) | What exists today | Status | Roadmap | Size |
| --- | --- | --- | --- | --- | --- | --- |
| F2-AC5 | Demand queue: domain and count only; under 5 shown as "fewer than 5" without the domain; personal domains skipped | none | `contact_demand` (domain and count only), daily `contact-demand` task, `GET /v1/admin/contacts/demand`; `contacts.integration.test.ts` | Met (back end) | 3A.1 | - |
| F6-AC8 | No send without a source URL and verified date, whatever the status | Approve | `request-guards.ts` requires `verified`, source, date and destination; the new statuses and `stale` do not exist | Partly | 3A.4 | M |
| F6-AC9 | No contact is not a dead end | none | The request is blocked with a reason and only an audit entry is written | Not met | 3A.7 | M |
| F6-AC10 | User-added contact unusable until reviewed | none | No way to add one | Not built | 3A.7 | M |
| F6-AC11 | Report a wrong contact | none | No control | Not built | 3A.8 | S |
| F6 contacts | Discovery on the company's domain with source and snippet | none | `api/contacts/*`: safe fetching, robots.txt, rule extraction, `auto_found` with source URL and passage; off until `CONTACT_DISCOVERY_ENABLED=true`; unit tests and `contacts.integration.test.ts` | Met (back end) | 3A.2 | - |
| F6 contacts | Feedback from replies, reports and bounces | Admin | None | Not built | 3A.5, 8.1 | M |
| F11-AC4 | Review queue: approve, edit, reject, logged | none | No admin | Not built | 3A.3 | L |
| F11-AC5 | Coverage without personal data | none | None | Not built | 3A.6 | M |
| F11-AC6 | Review queue shows a domain held by fewer than 5 users with no count and no user | none | No admin | Not built | 3A.3 | S |
| F6-AC12 | Check due at 180 days; stale and blocking at 365 | none | The verified date is stored and never expires | Not met | 3A.4 | S |
| F15-AC7, AC8 | Download the companies list and request history; own data only; nothing kept | none | "Your data" shows and deletes; no download | Not built | 2.9 | M |
| F14 support | Installable help centre | none | No help centre | Not built | 4.6 | S |
| PRD 4.5 | Screens match their boards (`docs/design/source`) or the difference is an ADR | all built screens | Differences listed below under "Design boards", as found at `7b04bac`; no ADR records them | Not met | D.1 to D.6 | L |

## PRD requirements outside the F-numbers

| Ref | Requirement | Status | Note | Class | Size |
| --- | --- | --- | --- | --- | --- |
| §1.2, §4.1.4 | Show RAG, an agent loop and MCP in real use | Not built | `services/ai` has only `/healthz`; its folders are empty | Not built yet | L |
| §4.1.1 | 15 test users send a request | Not met | Real sending is off; no deployment | Not built yet | L |
| §4.1.2 | 50+ real requests, replies recorded and classified | Not met | Needs real contacts, verified wording, sending, classifier | Not built yet | L |
| §4.1.3 | Publish real results | Not built | No product site | Not built yet | L |
| §4.3.1 | User approves every outbound request | Met | Service guard and database triggers | - | - |
| §4.3.2, §8 | Minimum data; no email text | Met | Tests scan the schema and logs | - | - |
| §4.4 | Wording rules in UI, emails, docs | Partly | App and code pass the lint; the boards still break them (the draft grammar fault was fixed in Stage 0) | Doc out of date | S |
| §6 | Five surfaces | Partly | One of five (the app) | Not built yet | L |
| §7 F6, F9 data | Real grievance contacts to send to | Not met | `services/api/catalog/catalog.json`: 5 entries, 3 fictional with contacts, 2 real with none. Real ones go in a local file, by hand | Intentional (no real contacts in the repo); process not built | M |
| §8 retention | 7-day undo, Delete now, tombstone, 30-day inbox retention | Met | `api/auth/account.service.ts`, migration 0014; `account-deletion.integration.test.ts` | - | - |
| §8 retention | Anonymised registry counts kept after deletion | Not built | Nothing aggregated exists | Doc out of date | S |
| §10 | Success metrics measured | Not built | No instrumentation or report | Not built yet | M |
| §13 | Privacy policy, terms, grievance contact for Erase.me before any external user | Not built | None in the app | Not built yet | M |
| §1, §13 | DPDP wording and dates verified | Not met | `STATUTE_CITATION.verified=false` | Intentional gate; owner action | S |

## TRD promises not met

| TRD | Promise | Today |
| --- | --- | --- |
| 6.3 | `PATCH /v1/companies/{id}`, money, exposure, overview, tickets, the rest of the admin routes | Absent (proof pack, admin users, requests, overview, operations and contacts built 2026-12-15) |
| 6.4 | Row-level security (assumption) | Absent; ownership enforced in services |
| 6.5 | BullMQ jobs, `bounce-detect`, `notify`, `enrich-company`, `refresh-registry` | In-process scheduler (poll replies, follow-up sweep, purge); the rest absent |
| 6.6 | Official Gmail library; `Erase.me/Requests` label | Small fetch client; label skipped (TRD 6.6 records this) |
| 7 | AI service, RAG, agent loop, MCP, evals in CI | Health check only |
| 8.3 | KMS-managed key, HSTS, dependency and secret scanning | Local key behind an interface; web sets a content security policy; no HSTS or scans in CI |
| 8.3 | Rate limits on auth, scan, send, tickets | Auth only; send has a daily cap for real sends |
| 8.4 | Data export (assumption) | Absent |
| 10 | Metrics, tracing, alerts, five runbooks | Structured logs; runbooks for e2e and web origin only |
| 11, 13 | Fake Gmail server, seed script, accessibility on every screen, visual comparison | Fakes inside tests and e2e; axe on main screens; no visual comparison |
| 12 | Deploy pipeline, staging, feature flags | None (`infra/terraform` empty) |

**TRD text now out of date:** §6.3 (follow-up, outcome, submitted and deletion routes are missing; `/v1/inboxes/connect/callback` does not exist); §6.4 (`request_followups`, `job_runs`, deletion columns, `kept_at`, new event types); §6.5 (BullMQ, daily follow-up); §8.4 ("deletion job"); §12 (e2e runs on every push and daily).

## Design boards

*Stage D (roadmap) retakes this comparison on current `main` against `docs/design/source` and adds a severity to each difference. The board index, and the source-against-export check (34 boards: 27 alike, 1 animated counter, 6 with invisible pixel differences), are in `docs/design/BOARDS.md`.*

| Board | Side by side (`side-by-side/`) | Built | Main differences |
| --- | --- | --- | --- |
| 01 Connect | `01-connect-inboxes.png` | Yes | No step indicator, priority editor, Workspace note or sticky button; adds "How it works" and the send explanation |
| 02 Home | `02-home.png` | Partly | See F3. Board states "312 companies hold your data" and "hold your Aadhaar" |
| 03 Money | `03-money-leaks.png` | No | - |
| 04 KYC | `04-kyc-exposure.png` | No | - |
| 05 Approve | `05-approve-requests.png` | Yes | Different layout; demand-style draft on the board; at 320px "Approve and send" wraps to three lines |
| 06 Tracker | `06-request-tracker.png` | Partly | "Reported erased" for "Deleted"; "Follow up" for "Chase now"; no proof pack, registry link or company initials; rows do not show what was reported or when |
| 07 Leak | `07-leak-trace.png` | No | - |
| 08 Registry | `08-who-honors-deletion.png` | No | - |
| Landing | `landing-page.png` | No (sign-in page instead) | See F10 |
| D-Overview | `desktop-overview.png` | Partly | Sidebar has Inboxes and Your data, not Money, Exposure, Aliases, Registry or the inbox list; no KYC, requests or subscriptions panels; no header action |
| D-Requests | `desktop-requests.png` | Partly | List, not table; no draft side panel, "Needs you" counts, row actions or proof pack |
| D-Connect | `desktop-connect-inboxes.png` | Yes | One column, not two; no inbox list in the sidebar |
| D-Money, D-Exposure, D-Aliases, D-Registry | `desktop-*.png` | No | - |
| 8 Admin, 5 Support, 5 Product | `admin-*.png`, `support-*.png`, `product-*.png` | No | - |
| No board | `app-only-*.png` | - | Sign-in, empty overview, draft results, every request state (draft, web form, sent, automatic reply, reply, outcome, follow-up), Your data, paused, deleted, offline |

## Changes made on purpose, and where the documents were not updated

*As found at the audit. PRD 1.1 and TRD 1.1 (2026-11-29) address the PRD and TRD entries; board changes are listed in `docs/design/BOARD-UPDATES.md`.*

| Change | Reason | PRD updated? | Boards updated? | Places NOT updated |
| --- | --- | --- | --- | --- |
| Hedged wording | PRD 4.4 | Yes (4.4) | No | `Main` hero and cards ("holds your data", "hold Aadhaar", "leaked"); `Home` headline and Risk card; `Leak` chip; `DesktopLeak` subtitle ("who leaked it") |
| "Reported erased", "Reported by you" | A report, never a verified fact | Partly (F7 outcome; the list label and count are not named; F9b still says "Confirmed deletion in writing") | No | `Home`, `Tracker`, `DesktopOverview`, `DesktopRequests`, `Main` ("Deleted", "confirmed deleted") |
| Follow-up banner "Follow up", from day 30, one only | Approval first; no early chasing | Yes (F7) | No | `Tracker`, `DesktopRequests` ("Chase now", "Day 21 of 30 follow-up ready") |
| User sets the outcome; no classifier yet | Headers only | Yes (F7) | No | `Tracker`, `DesktopRequests` show inferred notes ("Asked for ID proof") |
| "Your data" screen | Deletion needs a place | Partly (§8 retention only: no feature, story, AC or screen) | No board exists | PRD §7; design README; TRD §6.3 |
| 7-day undo and Delete now | Mistakes can be undone | Yes (§8) | No board | TRD §6.3, §8.4; `SupportArticle` "Delete your account"; older OPEN-QUESTIONS line on deletion |
| Polite request, statute behind a gate | Rights provisions not yet in force | No (F6) | No | PRD F6; TRD 7.5, 7.6; `Approve`, `DesktopRequests` draft text |
| Fixed template instead of AI drafting | Phase 1 scope | No | - | PRD F6; TRD 7 |
| Web-form requests and "Mark as submitted" | Some companies take no email | No | No board | PRD F6, F7; `Approve`, `Tracker` |
| "Keep this" | The person may want to stay | No | No | PRD F2 or F6; `Approve` shows "Skip" |
| Company's own deletion link | Shorter route | No | No | PRD F6 |
| Must keep: no request offered, new meaning | Accounts that must keep working | No (4.3, F5) | No | PRD 4.3.4, F5; `KYC`, `DesktopKYC`, `Approve` |
| Likely/Possible and "Looks in use/unused" | Show strength of evidence | No (F4 rule is 90 days, subscriptions) | No | PRD F2, F4; `Home`, `DesktopOverview` |
| No Gmail label | No extra scope | No (F6) | - | PRD F6 |
| Consent mentions sending | Honest consent | Yes (F1 rules) | No | `Connect`, `DesktopConnect`, `Main` ("Read-only") |
| Money and Risk "Not available yet"; app navigation | Deferred features | No (OPEN-QUESTIONS only) | No | PRD F3; `Home`, all desktop boards |
| Offline page kept after sign-out | Offline screen must still show | No (F14 rules) | - | PRD F14 |
| Real-send gates, daily cap, wording sign-off | Safety | No | - | PRD F6, F7 |
| Phases | Tracking was built as "Phase 2", with day-30 follow-ups | No (§5 puts them in Phase 3) | `ProductRoadmap` shows the old plan | PRD §5; `ProductRoadmap` |
| Retention after disconnect decided (30 days) | - | Partly (§8 still marked [OPEN]; §12 q3) | - | PRD §8, §12 |

## Discussed in chat, not in the PRD: PRD change needed

Only the names below were given, so nothing here is specified yet.

| Item | Nearest thing today | Conflicts to settle first | Status |
| --- | --- | --- | --- |
| **Aadhaar map** with statuses confirmed, you-said, likely, company-confirmed | F5 and the KYC boards (holdings only "likely") | "Confirmed" and "company-confirmed" go beyond F5-AC1 unless the source is shown | **PRD change needed** |
| **Aadhaar map: opt-in body scan** | None | Contradicts F2 rules and F2-AC4, §8 (no bodies), TRD 6.6 and 16.7 (text never fetched) and the consent panel ("We do not open message bodies"). Needs a new privacy decision, consent and Google verification review | **PRD change needed** |
| **Admin: performance** | F11 Overview (system health) | - | **PRD change needed** |
| **Admin: users** | F11 Users and Look up (in PRD, not built) | - | **PRD change needed** if it goes beyond masking and reveal |
| **Admin: directory CMS** | F11 Companies; today a hand-edited JSON catalog | - | **PRD change needed** |
| **Admin: content CMS** | None; TRD 9 plans Markdown files | Conflicts with the static-content approach | **PRD change needed** |
| **Admin: operations** | F11 Requests (bounces, follow-ups) | - | **PRD change needed** |
| **Admin: roles, audit log** | F11 rules and audit (in PRD; only audit writes exist) | - | **PRD change needed** if roles differ from Owner, Operator, Support |
| **Support: help centre** | F12 (in PRD, boards exist, not built) | - | **PRD change needed** if scope differs |
| **Support: report a problem** | F12 "Raise a ticket" | In-app entry point is not in the PRD | **PRD change needed** |
| **Support: admin support inbox** | F11 Tickets, F12 | - | **PRD change needed** if it differs from the ticket queue |
| **Public product website** | F13 (product site) and F10 (landing) | Decide whether this is F13, F10 or new | **PRD change needed** |

## Top 15 gaps

| # | Gap | Why it matters | Ref | Size |
| --- | --- | --- | --- | --- |
| 1 | ~~Outgoing drafts say "you likely holds"~~ **Fixed in Stage 0** | Goes to companies under the person's name | F6 | - |
| 2 | No AI service: no RAG, agent loop or MCP | A stated purpose of the portfolio | §1.2, F6 | L |
| 3 | No real company can be contacted and the only way to add contacts is a hand-edited file (planned: contacts intelligence) | Blocks every real-world goal and test users | §4.1, F6-AC4, F6-AC8 to AC11, roadmap 1.9 and 3A | L |
| 4 | No privacy policy, terms or grievance contact for Erase.me | Required before any external user | §13 | M |
| 5 | Never run on real services: Google sign-in and send, installed app on phones, a large inbox, no deployment | The claim to prove is untested | §1.1, F1-AC1, F2-AC1, F14-AC4 | M |
| 6 | Product site not built | The Phase 3 gate and where evidence goes | F13, §4.1.3 | L |
| 7 | No success metrics | A product portfolio needs evidence | §10 | M |
| 8 | Bounces never detected | Dead contacts look like silence and would skew any registry | F6 | M |
| 9 | "Not mine", correct and merge missing | Wrong detections cannot be fixed | F2-AC3 | M |
| 10 | ~~Screen bugs: company list not refreshing during a scan; send confirmation never shown; no link from Requests to Review; `no_reply` not set when a follow-up is blocked~~ **Fixed in Stage 0** | Visible in the core flow | F2, F6, F7 | - |
| 11 | PRD, TRD and boards behind the product (list above) | The sources of truth mislead | all | M |
| 12 | ~~Proof pack not built~~ **Back end built 2026-12-15 (7.1)**; the download button waits for its board | Promised on the tracker boards | F7-AC3 | S |
| 13 | No notifications | Nobody hears of a reply unless they open the app | F14, F7 | M |
| 14 | Public record (registry and methodology) and landing page not built | The differentiator; waits for data and legal review | F9, F9b, F10 | L |
| 15 | Risk and Money not built, two of the four headline numbers | The home screen's promise; deferred on purpose | F4, F5, F3 | L |

Also not built, behind these: admin (F11), help centre (F12), aliases and leak trace (F8, a later bet), reply classification (Phase 3).
