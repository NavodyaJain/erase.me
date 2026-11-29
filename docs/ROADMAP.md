# Roadmap

2026-11-29 · PRD 1.2. **Everything is in launch scope** (ADR 0010). Launch happens only when every stage is built and every
PRD gate is met. **The order of the stages is proposed**, not approved.

- **Phases** (PRD section 5) are validation gates: 0 Validate, 1 Thin slice, 2 Test users, 3 Decide.
- **Stages** below are the build order. No dates: the PRD's week numbers no longer apply.

Status: **Done** built and tested with fakes · **Partly** · **To do** · **Owner** a decision or manual task.

## Overview

| Stage | What | Depends on | Gate it serves |
| --- | --- | --- | --- |
| P0 | Phase 0 validate (owner) | nothing; runs alongside stage 1 | **Gate 0** |
| 1 | Thin slice, made real | nothing | **Gate 1** |
| 2 | Value features: Money, Risk/KYC, Aadhaar map, aliases | 1 | - |
| 3 | Admin platform and CMS | 1; flags from 2 | - |
| 4 | Support | 3 | - |
| 5 | Landing page (F10) and portfolio site (F13) | 1; screens from 2 to show; 4 for help links | - |
| 6 | Notifications | 1; events from 4 | - |
| 7 | Proof pack | 1 | - |
| 8 | Bounce detection | 1; 3 for the fix queue | - |
| 9 | AI service, drafting, classifier | Gate 1; reply-text decision; 3 for review | Gate 3 (reply sorting) |
| 10 | Registry and methodology | 1, 3, 5, 8; legal review | - |
| 11 | Success metrics | 1 to 10 | Gates 2 and 3 |
| 12 | Hardening and deployment | 1 to 11 | - |
| 13 | Test users | 12, Gate 0 | **Gate 2** |
| 14 | Results published | 13, 9, 10 | **Gate 3**, then launch |

## Phase 0 validate (owner actions)

**Gate 0: need confirmed in interviews.** Nothing is recorded yet.

| # | Action | Status |
| --- | --- | --- |
| P0.1 | Run 8 to 10 interviews; log each | Owner |
| P0.2 | Send 5 requests by hand from your own Gmail; log every reply | Owner |
| P0.3 | Verify DPDP wording and commencement dates | Owner |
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
Your reading: erased / refused / needs information / no answer yet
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
| 1.7 | Installable app and offline page | F14 | 1.1 | Partly (device checks in stage 12) |
| 1.8 | "Not mine" | F2-AC3 | 1.2 | To do |
| 1.9 | Real contacts through the directory: local catalog file, each with source and date. **No lender or broker until 2.2** | F2, F6, ADR 0007 | - | Owner |
| 1.10 | Verified legal wording; request wording reviewed; follow-up wording signed off | F6, F7 | P0.3 | Owner |
| 1.11 | Turn on real sending for the owner only | F6 | 1.9, 1.10 | Owner |
| 1.12 | **Gate 1:** a real send from your own inbox; full flow works, reply seen | §5 | 1.11 | To do |

## Stage 2: value features

Depends on: stage 1. Alias mail needs a domain that can receive mail (brought forward from stage 12).

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 2.1 | Money: subscriptions, yearly total, renewals, cancel links | F4 | 1.2 | To do |
| 2.2 | "May have to keep records": second flag, reviewed wording, request allowed | 4.3.4, F5, F6 | 1.10 | To do |
| 2.3 | Risk and KYC: holdings, risk levels, screen | F5 | 2.2 | To do |
| 2.4 | Aadhaar map: likely, you-said, confirmed, company-confirmed | F5, ADR 0006 | 2.3 | To do |
| 2.5 | Aliases and leak trace | F8 | Inbound mail; decision on what is kept | To do |
| 2.6 | Correct and merge companies | F2 | 1.8 | To do |
| 2.7 | Full overview: four numbers, ranked actions, navigation | F3 | 2.1, 2.3, 2.5 | To do |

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

## Stage 5: landing page and portfolio site

Depends on: stage 1; stage 2 for what the pages show; stage 4 for help links.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 5.1 | Privacy policy, terms, grievance contact for Erase.me | §13 | - | To do |
| 5.2 | Consumer landing page; leaderboard shows labelled sample data until stage 10 | F10 | 5.1, 2.x | To do |
| 5.3 | Portfolio site: case study, roadmap, research, build log | F13 | P0.1 for research | To do |

## Stage 6: notifications

Depends on: stage 1; stage 4 for ticket replies. Built against a local mail catcher; real delivery is checked in stage 12.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 6.1 | Email notices with no personal content | F14, F7, F12 | 1.5, 4.2 | To do |
| 6.2 | Web push, opt-in | F14 | 6.1 | To do |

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

Depends on: **Gate 1**; for the classifier, the owner's decision on reading reply text; stage 3 for the review queue.
**It may start as soon as Gate 1 is met**, alongside stages 2 to 8, and may continue while test users run.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 9.1 | Service, extraction, RAG with citations, agent loop, MCP, evals | §1.2, TRD 7 | 1.12 | To do |
| 9.2 | AI drafting behind the same wording gates | F6 | 9.1, 3.4 | To do |
| 9.3 | Decide whether reply text may be read | TRD 6.6, ADR 0006 | - | Owner |
| 9.4 | Reply sorting with confidence; low confidence reviewed in admin | F7, F11 | 9.1, 9.3, 3.5 | To do |

## Stage 10: registry and methodology

Depends on: stages 1, 3, 5 and 8; legal review.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 10.1 | Methodology, versioned, with the evidence rule | F9b, ADR 0011 | 1.5, 8.1 | To do |
| 10.2 | Stats job and public endpoints: "reported by users", sample size, dates, 10-request minimum | F9 | 10.1 | To do |
| 10.3 | Registry screens and landing leaderboard; add "honored" to the wording lint | F9, F10 | 10.2, 5.2 | To do |
| 10.4 | Company statements, corrections, admin review | F9b, F11 | 10.2, 3.1 | To do |
| 10.5 | Legal review before public | F9b | 10.1 to 10.4 | Owner |

## Stage 11: success metrics

Depends on: stages 1 to 10.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 11.1 | Measures and report, no personal data | §10 | - | To do |
| 11.2 | Show them in admin Performance | F11 | 11.1, 3.6 | To do |

## Stage 12: hardening and deployment

Depends on: stages 1 to 11.

| # | Item | Ref | Needs | Status |
| --- | --- | --- | --- | --- |
| 12.1 | Hindi, once English wording is final | §9 | 3.4 | To do |
| 12.2 | Deployment, staging, backups, key management, HSTS, rate limits, scans, monitoring, runbooks, move jobs to workers | TRD 8, 10, 12 | - | To do |
| 12.3 | Threat model, privacy and security review | §13 | 12.2 | To do |
| 12.4 | Real-device PWA and sign-in checks, Lighthouse, accessibility, large-inbox scan and scan-cap message | F14, F2-AC1 | 12.2 | To do |
| 12.5 | Google test-mode users; start verification for public launch | F1, TRD 6.6 | 12.2, 5.1 | Owner |

## Stage 13: test users

Depends on: stage 12 and Gate 0.

| # | Item | Ref | Status |
| --- | --- | --- | --- |
| 13.1 | Invite 15 test users, observe, fix blockers | §4.1, §5 | To do |
| 13.2 | **Gate 2:** most users send at least one request | §5 | To do |

## Stage 14: results published, then launch

Depends on: stage 13; stages 9 and 10.

| # | Item | Ref | Status |
| --- | --- | --- | --- |
| 14.1 | 50+ real requests, replies recorded and sorted | §4.1.2 | To do |
| 14.2 | **Gate 3:** day-30 follow-ups, reply sorting and results published on product.erase.me | §5, F13 | To do |
| 14.3 | Google verification complete; legal sign-off | TRD 6.6, F9b | Owner |
| 14.4 | **Launch** | ADR 0010 | To do |

The registry may launch showing "Not enough requests yet": a rate needs 10 or more requests for a company.

## Where the build stands

Stage 1 is mostly built; Gate 1 is not met. Some earlier branches called reply tracking and account deletion "Phase 2": in
these terms they are stage 1. The day-30 follow-up belongs to the Gate 3 contents and was built early.

## Coverage

F1: 1.1 · F2: 1.2, 1.8, 2.6 · F3: 1.3, 2.7 · F4: 2.1 · F5: 2.2 to 2.4 · F6: 1.4, 2.2, 8.2, 9.2 · F7: 1.5, 7.1, 8.1, 9.4 ·
F8: 2.5 · F9: 10.2, 10.3 · F9b: 10.1, 10.4, 10.5 · F10: 5.2 · F11: stage 3, 4.3, 11.2 · F12: stage 4 · F13: 5.3, 14.2 ·
F14: 1.7, stage 6, 12.4 · F15: 1.6

## Open points about this order

1. Test users are in stage 13, after everything is built. The AI service can run in parallel with them only for the part
   still unfinished then. To get test users earlier, stage 12 and 13 would have to move up.
2. Is Gate 0 required before stage 2 starts? As written it is required only before test users.
3. Registry (10) follows the AI service (9) in order, but its evidence rule needs no classifier.
4. Alias mail needs infrastructure before stage 12; notifications are only proven after it.
