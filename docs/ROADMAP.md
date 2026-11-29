# Roadmap

2026-11-29 · PRD 1.3. **Everything is in launch scope** (ADR 0010). **Launch requires every stage built and every PRD gate
met.** **The order is proposed**, not approved.

- **Phases** (PRD section 5) are validation gates: 0 Validate, 1 Thin slice, 2 Test users, 3 Decide.
- **Tracks** run on their own clock: the portfolio site (the project's main deliverable) and Phase 0.
- **Stages** are the build order. Stages 2A and 2B come right after stage 2. Stage 2C (aliases) and stages 3 to 10 are built
  **while test users run**. Legal pages (5.1) are built early, before test users. There is no stage 13: test users are
  stage 2B. No dates: the PRD's week numbers no longer apply.

Status: **Done** built and tested with fakes · **Partly** · **To do** · **Owner** a decision or manual task.

## Overview

In build order.

| Stage | What | Depends on | Gate it serves |
| --- | --- | --- | --- |
| **F13 track** | Portfolio site: the main deliverable | nothing to start; interview themes need P0.1; results need 14 | Gate 3 (where results are published) |
| **P0** | Phase 0 validate (owner) | nothing | **Gate 0**: blocks test users and any claim that the need is confirmed, not the build |
| **1** | Thin slice, made real | nothing | **Gate 1** |
| **2** | Value features: Money, Risk/KYC, Aadhaar map | 1 | - |
| **2A** | Staging deployment | Gate 1, stage 2 | - |
| **2B** | Test users | 2A, Gate 0, legal pages (5.1, built early) | **Gate 2** |
| **2C** | Aliases and leak trace | 2B under way; inbound mail | - |
| 3 | Admin platform and CMS | 1; flags from 2 | - |
| 4 | Support | 3 | - |
| 5 | Consumer landing page (F10); privacy policy, terms, grievance contact | 5.1: nothing, **built early**. 5.2: 5.1 and 2 | - |
| 6 | Notifications | 1; 4 for ticket replies | - |
| 7 | Proof pack | 1 | - |
| 8 | Bounce detection | 1; 3 for the fix queue | - |
| 9 | AI service, drafting, classifier | Gate 1; 3 for review; privacy review before the classifier ships | Gate 3 (reply sorting) |
| 10 | Registry and methodology | 1, 3, 5, 8; legal review | - |
| 11 | Success metrics | 1 to 10 | Gates 2 and 3 |
| 12 | Hardening and production deployment, Hindi | 2A, 2C, 3 to 11 | - |
| 14 | Results published, then launch | 2B, 9, 10, 12 | **Gate 3**, then launch |

## Portfolio site (F13) track

**The main deliverable of this project.** Starts now, alongside stage 1 and Phase 0. Static pages on product.erase.me, no
sign-in, no tracking. **It does not depend on admin, support or the app's staging deployment.**

| # | Item | Needs | Status |
| --- | --- | --- | --- |
| PF.1 | Static site: home, navigation, "sample data" labels, its own static hosting | - | To do |
| PF.2 | Pre-publish check of every document and image: no personal data, secrets, real company contacts or local paths | - | To do |
| PF.3 | Publish what exists: PRD, TRD, ADRs | PF.1, PF.2 | To do |
| PF.4 | Publish the roadmap and the traceability audit | PF.1, PF.2 | To do |
| PF.5 | Fix the board wording first (`design/BOARD-UPDATES.md`, P1), **then** publish the boards | PF.1, PF.2 | To do |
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
| P0.3 | Verify DPDP wording and commencement dates. **Dates done** (Act and Rules, PRD section 13). Left: read the citation paragraph and the draft wording | Owner |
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

Depends on: nothing.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 1.1 | Sign-in, up to 5 inboxes, consent, disconnect | F1 | - | Done |
| 1.2 | Header-only scan, company list, Likely/Possible, activity hints, Keep this | F2 | 1.1 | Done |
| 1.3 | Overview with built actions | F3 | 1.2 | Done |
| 1.4 | Drafts, review, approval by hash, gated send, web forms, own deletion page | F6 | 1.2 | Done (test sends) |
| 1.5 | Tracker, header-only reply checks, reported answers, day-30 follow-up | F7 | 1.4 | Done (real follow-ups off) |
| 1.6 | Your data, deletion, retention, purge | F15 | 1.1 | Done |
| 1.7 | Installable app and offline page | F14 | 1.1 | Partly (device checks in 2A) |
| 1.8 | "Not mine" | F2-AC3 | 1.2 | To do |
| 1.9 | Real contacts through the directory: local catalog file, each with source and date. **No lender or broker until 2.2** | F2, F6, ADR 0007 | - | Owner |
| 1.10 | Read the citation paragraph, then flip `STATUTE_CITATION.verified` (dates verified, PRD section 13); request wording reviewed; follow-up wording signed off | F6, F7 | P0.3 | Owner |
| 1.11 | Turn on real sending for the owner only | F6 | 1.9, 1.10 | Owner |
| 1.12 | **Gate 1:** a real send from your own inbox; full flow works, reply seen | §5 | 1.11 | To do |

## Stage 2: value features

Depends on: stage 1. Aliases (was 2.6) moved to stage 2C, so test users do not wait on inbound mail.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2.1 | Money: subscriptions, yearly total, renewals, cancel links | F4 | 1.2 | To do |
| 2.2 | "May have to keep records": second flag, reviewed wording, request allowed | 4.3.4, F5, F6 | 1.10 | To do |
| 2.3 | Outcome "Company cited a legal record-keeping reason" | F7, ADR 0011 | 1.5 | To do |
| 2.4 | Risk and KYC: holdings, risk levels, screen | F5 | 2.2 | To do |
| 2.5 | Aadhaar map: likely, you-said, confirmed, company-confirmed | F5, ADR 0006 | 2.4 | To do |
| 2.7 | Correct and merge companies | F2 | 1.8 | To do |
| 2.8 | Full overview: four numbers, ranked actions, navigation (the leak action arrives with 2C) | F3 | 2.1, 2.4 | To do |

## Stage 2A: staging deployment

Depends on: Gate 1 and stage 2 (which no longer includes aliases). Needs no inbound mail.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2A.1 | Staging: hosting, database with backups, secrets and key management, HTTPS and HSTS | TRD 8, 12 | 1.12 | To do |
| 2A.2 | Rate limits, logs and basic alerts, runbooks, dependency and secret scanning | TRD 8, 10 | 2A.1 | To do |
| 2A.3 | Privacy and security review before any external user; threat model | §13 | 2A.1, 5.1 | To do |
| 2A.4 | Real-device app and sign-in checks, large-inbox scan, scan-cap message | F14-AC4, F2-AC1 | 2A.1 | To do |

## Stage 2B: test users

Depends on: stage 2A, **Gate 0**, and the legal pages (5.1, built early for this). Does **not** depend on aliases (2C).

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2B.1 | Add Google test-mode users | F1 | 2A, 5.1, P0.4 | Owner |
| 2B.2 | Turn on real sending for test users, within the daily cap; contacts verified for their companies | F6 | 2B.1, 1.10 | Owner |
| 2B.3 | Invite 15 test users, observe, fix blockers; problems reported by email until stage 4 | §4.1, §5 | 2B.2 | To do |
| 2B.4 | **Gate 2:** most users send at least one request | §5 | 2B.3 | To do |

## Stage 2C: aliases and leak trace

Depends on: test users under way (2B.3); inbound mail on its own domain. Runs alongside stages 3 to 10.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2C.1 | Aliases and leak trace, including the leak action on the overview | F8, F3 | 2B.3, inbound mail, decision on what is kept | To do |

## Stage 3: admin platform and CMS

Depends on: stage 1; the retention flags from stage 2.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 3.1 | Admin sign-in with 2FA, roles, audit log including views | F11 | 1.1 | To do |
| 3.2 | Users (masked, reveal, look up) | F11 | 3.1 | To do |
| 3.3 | Directory CMS | F11, ADR 0008 | 3.1, 2.2 | To do |
| 3.4 | Content CMS: templates and legal wording | ADR 0008 | 3.1 | To do |
| 3.5 | Requests, overview, operations | F11 | 3.1 | To do |
| 3.6 | Performance (first version; measures arrive in stage 11) | F11 | 3.5 | To do |

## Stage 4: support

Depends on: stage 3.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 4.1 | Help centre pages (static Markdown) with search | F12 | - | To do |
| 4.2 | "Report a problem" and My tickets | F12 | 3.1 | To do |
| 4.3 | Admin support inbox | F11, F12 | 3.1, 4.2 | To do |

## Stage 5: consumer landing page and legal pages

Depends on: 5.1 on nothing; 5.2 on 5.1 and stage 2. **5.1 is built early**, alongside stages 1 and 2.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 5.1 | Privacy policy, terms, grievance contact for Erase.me. **Built early: needed before 2A.3 and test users** | §13 | - | To do |
| 5.2 | Consumer landing page; leaderboard shows labelled sample data until stage 10 | F10 | 5.1, stage 2 | To do |

## Stage 6: notifications

Depends on: stage 1; stage 4 for ticket replies.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 6.1 | Email notices with no personal content | F14, F7 | 1.5, 2A | To do |
| 6.2 | Ticket reply emails | F12 | 6.1, 4.2 | To do |
| 6.3 | Web push, opt-in | F14 | 6.1 | To do |

## Stage 7: proof pack

Depends on: stage 1.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 7.1 | Proof pack PDF for any sent request | F7-AC3 | 1.5 | To do |

## Stage 8: bounce detection

Depends on: stage 1; stage 3 for the fix queue.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 8.1 | Detect bounces, mark the request and the contact | F6, F7 | 1.5 | To do |
| 8.2 | Admin task for a bounced or unknown contact | F6-AC4, F11 | 8.1, 3.3 | To do |

## Stage 9: AI service, drafting and classifier

Depends on: **Gate 1** (it may start then, alongside everything else, including test users); stage 3 for the review queue.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 9.1 | Service, extraction, RAG with citations, agent loop, read-only MCP, evals | §1.2, TRD 7 | 1.12 | To do |
| 9.2 | AI drafting behind the same wording gates | F6 | 9.1, 3.4 | To do |
| 9.3 | Separate opt-in consent to read replies, with withdrawal | F7, ADR 0012 | 1.5 | To do |
| 9.4 | Classifier: reply text in memory only, never stored, only on the user's sent requests; low confidence reviewed in admin | F7, F11 | 9.1, 9.3, 3.5 | To do |
| 9.5 | **Privacy review before the classifier ships**, including the model provider's retention terms | ADR 0012 | 9.3, 9.4 | Owner |

## Stage 10: registry and methodology

Depends on: stages 1, 3, 5 and 8; legal review.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 10.1 | Methodology, versioned: evidence rule (automatic replies excluded) | F9b, ADR 0011 | 1.5, 8.1 | To do |
| 10.2 | Stats job and public endpoints: "reported by users", sample size, dates; nothing for a company with fewer than 10 requests in total, including the legal record-keeping label | F9 | 10.1, 2.3 | To do |
| 10.3 | Registry screens and landing leaderboard; add "honored" to the wording lint | F9, F10 | 10.2, 5.2 | To do |
| 10.4 | Company statements, corrections, admin review | F9b, F11 | 10.2, 3.1 | To do |
| 10.5 | Legal review before public | F9b | 10.1 to 10.4 | Owner |

## Stage 11: success metrics

Depends on: stages 1 to 10. Gate 2 is counted by hand from request records until this exists.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 11.1 | Measures and report, no personal data | §10 | - | To do |
| 11.2 | Show them in admin Performance | F11 | 11.1, 3.6 | To do |

## Stage 12: hardening and production deployment

Depends on: stages 2A and 2C, and stages 3 to 11.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 12.1 | Hindi, **after the English wording is final** | §9 | 3.4 | To do |
| 12.2 | Production deployment, restore drills, monitoring, move jobs to workers | TRD 8, 10, 12 | 2A | To do |
| 12.3 | Full privacy and security review, accessibility, Lighthouse | §13, F14 | 12.2 | To do |
| 12.4 | Start Google verification for public launch | TRD 6.6 | 12.2, 5.1 | Owner |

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

Stage 1 is mostly built; Gate 1 is not met. Some earlier branches called reply tracking and account deletion "Phase 2": in
these terms they are stage 1. The day-30 follow-up belongs to the Gate 3 contents and was built early. The F13 track,
Phase 0 and stages 2 onward have not started.

## Coverage

F1: 1.1, 2B.1 · F2: 1.2, 1.8, 2.7 · F3: 1.3, 2.8, 2C.1 · F4: 2.1 · F5: 2.2, 2.4, 2.5 · F6: 1.4, 2.2, 2B.2, 8.2, 9.2 ·
F7: 1.5, 2.3, 7.1, 8.1, 9.3 to 9.5 · F8: 2C.1 · F9: 10.2, 10.3 · F9b: 10.1, 10.4, 10.5 · F10: 5.2 · F11: stage 3, 4.3, 11.2 ·
F12: stage 4, 6.2 · F13: PF.1 to PF.9, 14.2 · F14: 1.7, 2A.4, 6.1, 6.3, 12.3 · F15: 1.6

## Open points about this order

1. Test users start without in-app support (stage 4), admin tools (stage 3) or bounce detection (stage 8): problems and bad
   contacts are handled by hand.
2. The registry follows the AI service in order, but its evidence rule needs no classifier.
