# Roadmap

2026-11-29. Phase names and gates are PRD section 5's. Order inside and between stages follows dependencies. Dates are the
PRD's week numbers, not promises.

Status: **Done** built and tested with fakes · **Partly** · **To do** · **Owner** a decision or manual task, not code.

## Where things stand

| Phase (PRD) | Gate | State |
| --- | --- | --- |
| 0 Validate (weeks 1–2) | Need confirmed in interviews | No record in the repository. **[OPEN]** |
| 1 Thin slice (weeks 3–5) | Full flow works on own inbox | Code largely built. **Gate not met**: never run end to end on a real inbox with a real send |
| 2 Test users (weeks 6–8) | Most users send at least one request | Not started |
| 3 Decide (weeks 9–12) | Results published on product.erase.me | Follow-ups built early; reply sorting and publishing not started |

Earlier branches and messages called reply tracking and account deletion "Phase 2". In PRD terms they are part of **1 Thin
slice** (the tracker, and what test users need), and follow-ups are **3 Decide** work done early. Use only the PRD names.

## 0 Validate

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 0.1 | 8–10 interviews | §5, §10 | - | Owner |
| 0.2 | 5 requests sent by hand, every reply logged | §5 | - | Owner |
| 0.3 | Verify DPDP wording and commencement dates | §13 | - | Owner |
| 0.4 | Review request and follow-up wording | F6, F7 | 0.3 | Owner |
| 0.5 | Answer PRD open questions 1–4 | §12 | 0.1 | Owner |

## 1 Thin slice

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 1.1 | Sign-in, connect up to 5 inboxes, consent, disconnect | F1 | - | Done |
| 1.2 | Header-only scan, company list, Likely/Possible, Looks in use/unused, Keep this | F2 | 1.1 | Done |
| 1.3 | "Not mine" | F2-AC3 | 1.2 | To do |
| 1.4 | Overview with built actions; Money and Risk "Not available yet" | F3 | 1.2 | Done |
| 1.5 | Drafts (fixed template), review, approve by hash, send; web forms; own deletion page; "Needed for your account" | F6 | 1.2 | Done (test sends) |
| 1.6 | Tracker: states, header-only reply checks, "Reported by you", mark submitted | F7 | 1.5 | Done |
| 1.7 | Your data and account deletion, retention and purge | F15, §8 | 1.1 | Done |
| 1.8 | Installable app, offline page | F14 (shell) | 1.1 | Partly: no device or Lighthouse check |
| 1.9 | Real grievance contacts in the local directory file, verified by hand | F2, F6 | - | Owner |
| 1.10 | Turn on real sending for the owner only | F6 | 0.3, 0.4, 1.9 | Owner |
| 1.11 | **Gate:** connect own inbox, send, see the reply | §5 | 1.10 | To do |

## 2 Test users

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2.1 | Privacy policy, terms, grievance contact for Erase.me | §13 | 1.11 | To do |
| 2.2 | Deployment, staging, key management, HSTS, rate limits, backups, runbooks | TRD 8, 10, 12 | 1.11 | To do |
| 2.3 | Google test-mode users and consent screen | F1 | 2.1, 2.2 | Owner |
| 2.4 | Bounce detection | F6 | 1.6 | To do |
| 2.5 | "May have to keep records": second flag, wording, request allowed | 4.3.4, F6, ADR 0007 | 0.4. **Before any lender or broker is added** | To do |
| 2.6 | "Report a problem" (email at first, or minimal tickets) | F12 | 2.2 | To do |
| 2.7 | Success measurements, no personal data | §10 | 2.2 | To do |
| 2.8 | Real-device checks of the installed app; large inbox scan; message when the scan cap is reached | F14-AC4, F2-AC1 | 2.2 | To do |
| 2.9 | Notices of replies and due follow-ups by email | F14, F7 | 2.2, 2.1 | To do |
| 2.10 | Correct and merge companies | F2 | 1.3, test-user need | To do |
| 2.11 | Short support guide pages (static Markdown) | F12 | 2.2 | To do |
| 2.12 | **Gate:** 15 test users, observe, fix blockers | §5 | 2.1–2.8 | To do |

## 3 Decide

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 3.1 | Day-30 follow-up | F7 | 1.6 | Done (real follow-ups off until signed off) |
| 3.2 | Decide whether reply text may be read for classification | TRD 6.6, 16.7, ADR 0006 | 2.12 | Owner |
| 3.3 | AI service: extraction, RAG with citations, agent loop, MCP, evals | §1.2, TRD 7 | 0.3 | To do. **[OPEN]** may start earlier as the portfolio goal; PRD §5 does not list it |
| 3.4 | AI drafting behind the same gates | F6 | 3.3 | To do |
| 3.5 | Reply sorting with confidence; low confidence reviewed by hand | F7 | 3.2, 3.3 | To do |
| 3.6 | Proof pack PDF | F7-AC3 | 1.6 | To do |
| 3.7 | Public product website with real results | F13, §4.1.3 | 2.7, 2.12 | To do |
| 3.8 | **Gate:** results published | §5 | 3.5 or hand sorting, 3.7 | To do |

## Deferred (PRD section 9): starts when the trigger happens, after Phase 3 unless the trigger comes first

In dependency order.

| # | Item | Ref | Trigger | Needs |
| --- | --- | --- | --- | --- |
| D.1 | Admin platform, part 1: sign-in, roles, audit log with views, users (masked, reveal, look up), requests, operations, overview | F11 | You handle requests by hand more than a few times a week | 2.2, 2.4 |
| D.2 | Directory CMS | F11, ADR 0008 | Editing the file by hand becomes frequent | D.1 |
| D.3 | Content CMS for templates and legal wording | ADR 0008 | Wording changes need no deploy | D.1 |
| D.4 | Support: help centre, report a problem, tickets, admin support inbox | F12, F11 | Support takes more than 2 hours a week | D.1, 2.6 |
| D.5 | Admin performance screen | F11 | After measures exist | D.1, 2.7 |
| D.6 | Exposure screen with risk levels and holdings | F5 | Test users ask what each company holds | 2.5, 3.3 (optional) |
| D.7 | Aadhaar map | F5, ADR 0006 | Same as D.6. **[OPEN]** move earlier? It needs only 1.2 and 2.5 | D.6 or 1.2 |
| D.8 | Registry methodology, corrections, company statements | F9b | 50+ requests logged | 3.5, D.1, legal review, evidence rule |
| D.9 | Public leaderboard | F9 | 50+ requests and 10+ per company | D.8 |
| D.10 | Marketing landing page (leaderboard section waits for D.9) | F10 | Before opening beyond invited users **[ASSUMPTION]**: PRD gives no phase | 2.1 |
| D.11 | Money: subscriptions, renewals, cancel links | F4 | Test users ask, or paying becomes the question | 2.12 |
| D.12 | Web push | F14 | Users miss email notices | 2.9 |
| D.13 | Aliases and leak trace | F8 | Test users want leak alerts and you can run mail infrastructure | 2.12 |
| D.14 | Hindi and other languages | §9 | Test users ask | D.3 |

## Future experiment (not in launch scope)

| Item | Condition |
| --- | --- |
| Opt-in body scan for the Aadhaar map, analysed only on the person's device | Its own privacy review, consent design and a check of Google's requirements (ADR 0006) |

## Coverage

F1: 1.1 · F2: 1.2, 1.3, 2.10 · F3: 1.4 · F4: D.11 · F5: D.6, D.7 · F6: 1.5, 2.4, 2.5, 3.4 · F7: 1.6, 3.1, 3.5, 3.6, 2.9 ·
F8: D.13 · F9: D.9 · F9b: D.8 · F10: D.10 · F11: D.1–D.5 · F12: 2.6, 2.11, D.4 · F13: 3.7 · F14: 1.8, 2.8, 2.9, D.12 ·
F15: 1.7

## Conflicts to settle

1. `docs/agents/README.md` build order calls admin, help centre, landing and a sample registry "Phase 2", and puts day-30
   follow-ups, classification and proof pack in "Phase 3". PRD §5 says Phase 2 is test users and defers admin/support and the
   leaderboard to their triggers. This roadmap follows the PRD. The brief was not changed.
2. The proof pack and the AI service are in no PRD phase. They are placed in 3 Decide **[ASSUMPTION]**.
3. PRD §9 says deferred features return on their trigger; "2.6" and "2.11" bring a small part of F12 forward for test users
   **[ASSUMPTION]**.
