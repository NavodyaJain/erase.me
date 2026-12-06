# Erase.me — Product Requirements Document (PRD)

Version 1.9 · 2026-11-29 · Owner: Navodya
Audience: product, design, engineering and AI coding agents. Read this with `docs/architecture/TRD.md`.
Anything marked **[ASSUMPTION]** is a proposal to confirm. Anything marked **[OPEN]** is an unresolved question. Anything marked **(planned)** is agreed but not built. Build order is in `docs/ROADMAP.md`; decisions are in `docs/adr/`.

---

## 1. Summary

Erase.me is a D2C, India-first, AI-native "digital life audit". The user connects one or more Gmail inboxes. Erase.me finds the companies that hold their data, shows what those companies cost them (Money) and what they may still hold (Risk), and sends erasure requests under the Digital Personal Data Protection Act, 2023 (DPDP Act) from the user's own Gmail after they approve (Control). It tracks replies, follows up, and builds a public record of how companies respond to deletion requests.

One-line pitch: *Find who holds your data, see what it costs and exposes, and make them delete it.*

### 1.1 The claim this product must prove
People will connect Gmail, send an erasure request, and companies will respond. Everything in this PRD serves that claim, and all of it is in launch scope (section 9, ADR 0010). The claim decides what is made real and tested first.

### 1.2 Purpose of the project
This is a portfolio product built to demonstrate product management, plus hands-on use of RAG, an agent loop and MCP connectors. It must do real work for real users (a test cohort), not be a demo or a chatbot. Domains of the owner's employer (CRM, EHR, RCM) are out of scope.

---

## 2. Problem

- People have signed up to dozens or hundreds of services over many years across several email addresses. They cannot list them.
- Some of those companies hold sensitive documents (Aadhaar, PAN, selfie, bank statements), often from loan, wallet or broker onboarding. Many accounts are abandoned.
- Subscriptions and autopays quietly continue, and renewals are missed.
- The DPDP Act gives data principals a right to correction and erasure (Section 12) and a right of grievance redressal (Section 13), but exercising it means finding the company, finding the contact, writing the request, tracking it and chasing it. Almost nobody does this.
- There is no public signal of how companies respond when asked to delete.

## 3. Users

| Persona | Description | Main need |
| --- | --- | --- |
| Primary: **Riya**, 24–35, urban India, uses Gmail, 3 inboxes (current, college, old) | Has used loan apps, wallets, brokers, travel and streaming apps. Privacy-aware but busy | See everything in one place and clean it up without effort |
| Secondary: cost-conscious subscriber | Wants to find forgotten subscriptions | Money back, cancel links |
| Internal: **Admin/operator** | The owner and, later, a few staff | Keep requests flowing, fix bad contacts, review low-confidence labels, handle tickets |
| Public: **Reader** of product.erase.me | Hiring managers, PMs, peers | Understand the product thinking and evidence |

## 4. Goals, non-goals, principles

### 4.1 Goals (first 12 weeks)
1. 15 test users complete the flow: connect Gmail, see companies, approve and send at least one request.
2. 50+ real requests sent; every reply recorded and classified.
3. Publish real results on product.erase.me (reply rate, share reported erased, time to reply), including failures.
4. Ship a clean, tested, documented codebase that shows RAG, an agent loop and MCP in real use.

### 4.2 Non-goals (v1)
- No native mobile apps and no Flutter codebase. The product ships as a responsive web app that is installable as a Progressive Web App (PWA). App-store listings are out of scope for v1.
- No non-Gmail providers.
- No legal advice, no promise of deletion, no guarantee of compliance by companies.
- No selling or sharing of user data. No ads.
- No automatic sending without user approval.
- No reading of message bodies, with one opt-in exception: with separate consent, the reply classifier may read replies on requests the user sent, in memory only (F7, ADR 0012). An opt-in, on-device body scan is only a possible future experiment with its own privacy review (ADR 0006).
- No monetisation in v1.

### 4.3 Product principles
1. **User approves every outbound request.** Nothing is sent without an explicit action.
2. **Read-only by default.** Gmail access is the minimum needed. Company names and dates are kept, not email text.
3. **Honest wording.** We say "likely holds", "may have", "looks unused". We never state as fact what we infer.
4. **Be honest about limits.** Two cases, never merged (ADR 0007): **"Needed for your account"** (an account the person needs; no request is offered) and **"May have to keep records"** (lenders, brokers and others that may be required to retain data; a request is allowed with hedged wording **(planned)**). Neither ever carries a promise of deletion.
5. **Evidence before features.** Each phase ends in a gate.
6. **Fair public data.** Registry rates only show for companies with 10 or more requests. No user is identifiable.

### 4.4 Wording rules (mandatory in all UI, emails, docs)
- Use: "likely holds", "may have", "looks unused", "may have to keep records", "reported by users".
- Never use: "will delete", "guaranteed", "your data is safe", "leaked" as a fact (use "may have shared"), "honored" for a company (ADR 0011).
- An answer from a company is the user's own report. Show it as "Reported by you"; in lists use "Reported erased", "Reported refused" and "Reported: needs information". Never show a bare "Deleted" as a fact.
- A late request is offered a "Follow up", politely. Never "chase", and never a claim that a deadline was missed.
- Confidence is "Likely" or "Possible"; activity is "Looks in use" or "Looks unused", and is a hint from message dates.
- Consent copy says that sending permission is asked for too; never describe the connection as read-only without saying that.
- Sentence case. No exclamation marks, no emoji, no hype words.
- Anything that is sample data is labelled "sample data".

### 4.5 Screens follow the boards (mandatory, ADR 0014)
- Every screen task starts from its board. A missing, wrong or outdated board is fixed first (`docs/design/BOARD-UPDATES.md`).
- The pull request shows board against built, at phone and desktop widths, with fictional data.
- A screen is not done until it matches its board, or the difference is recorded as an ADR.
- The board source is `docs/design/source/*.dc.html`. It wins over the exported images in `docs/design/screens` and over any Figma file; differences are recorded in `docs/design/BOARDS.md`.
- Boards for planned screens that have none are drawn before the stage that builds them starts.
- Screenshots are attached to the pull request and never committed.

---

## 5. Scope by phase

| Phase | Weeks | Contents | Gate |
| --- | --- | --- | --- |
| 0 Validate | 1–2 | 8–10 interviews; 5 requests sent by hand; log every reply | Need confirmed in interviews |
| 1 Thin slice | 3–5 | Connect Gmail, company list, approve and send, request tracker | Full flow works on own inbox |
| 2 Test users | 6–8 | 15 test users, observe, fix blockers | Most users send at least one request |
| 3 Decide | 9–12 | Day-30 follow-ups, reply sorting, results published | Results published on product.erase.me |

The audit of the existing screens (roadmap D.1) comes before any new screen in the user app; the portfolio site does not wait for it. A staging deployment and test users (Gate 2) follow Gate 1, design alignment, contacts intelligence with the admin items it needs, "May have to keep records", and the legal pages; the value features continue while test users run, and aliases come after them; building continues while test users run (ADR 0010). Gate 0 does not block the build: it blocks test users, and any claim that the need is confirmed. The portfolio site (F13) starts now.

The phases are **validation gates**, not a limit on what is built. Every feature is in launch scope (section 9, ADR 0010). Erase.me launches only when everything is built and every gate is met.

The week numbers were estimated for a narrower scope and are not a schedule any more. **[OPEN]** new dates, and the 12-week frame in 4.1.

Where the build stands (2026-11-29): most of Phase 1 is built, but its gate is not met (nothing has been sent for real). Reply tracking and the answer the user reports (completing the tracker), the day-30 follow-up (listed in Phase 3, built early) and account deletion are also built. Phases 0 and 2 have no record yet. `docs/ROADMAP.md` places every feature.

---

## 6. Surfaces

| Surface | URL | Audience | Backend |
| --- | --- | --- | --- |
| Consumer landing page **(planned)** | erase.me (apps/web, public routes) | Visitors | Core API (leaderboard data) |
| User app | app.erase.me (apps/web) | Signed-in users: overview, requests, inboxes, "Your data" | Core API |
| Admin **(planned)** | admin.erase.me (apps/admin) | Owner/operators: performance, users, directory and content CMS, operations, support inbox, roles, audit log (F11) | Core API (admin routes) |
| Help center **(planned)** | support.erase.me (apps/support) | Users. Docs, guides, report a problem, follow tickets (F12) | Static Markdown + Core API (tickets) |
| Portfolio site **(planned)** | product.erase.me (apps/product) | Public readers. Roadmap, research, case studies, build log, decisions (F13) | None. Static Markdown |

Design reference: the Claude design canvas, 34 boards (landing, 8 phone screens, 7 desktop app screens, 8 admin, 5 support, 5 product). Screen file names are listed in `docs/agents/design-agent.md`.

---

## 7. Functional requirements

Each feature lists user stories, rules and acceptance criteria (AC). IDs are used in tickets and tests.

### F1 — Sign-in and connect inboxes (Connect)
**Stories**
- As a user I sign in with Google and add one or more Gmail inboxes.
- As a user I can see exactly what is read and what is kept, and disconnect any inbox.

**Rules**
- Sign-in identifies the user. Inbox connection is a separate, explicit consent step per inbox (incremental authorization).
- Gmail access is read-only plus send (send is used only when the user approves a request). **[ASSUMPTION]** scopes: `gmail.readonly` and `gmail.send`. See TRD section 7 for verification impact.
- Show a plain-language panel: "What we read / What we keep / What we use later / What we never do". It says that permission to send is asked for now and used only after an approval.
- Disconnect revokes the token immediately and stops scans for that inbox.
- While the app is in Google test mode, only allow-listed test users can connect (up to 100).

**AC**
- F1-AC1: A new user can sign in and connect an inbox in under 2 minutes in the happy path.
- F1-AC2: The consent panel appears before the Google consent screen.
- F1-AC3: Disconnect revokes the OAuth token at Google and marks the inbox disconnected; no further API calls are made to it.
- F1-AC4: Up to 5 inboxes per user.

### F2 — Scan and company discovery (Find)
**Stories**
- As a user I see a live scan of each inbox and a growing list of companies.
- As a user I can correct a wrong company, merge duplicates or mark "not mine".

**Rules**
- Detect sign-up, welcome, receipt, invoice, OTP-free account emails by sender domain, subject and headers (including `List-Unsubscribe`). Only metadata and minimal signals are persisted: company, category, first seen, last seen, signal types. Email bodies are not stored.
- A company has a canonical record (name, domains, category, grievance contact, source of contact).
- Scan is resumable and idempotent. Progress is shown (percent and count found).
- Category set: loan app, wallet/payments, broker/investing, credit, e-commerce, travel, streaming, education, social, SaaS, account provider, games, other.
- Confidence: **Likely** with a welcome, receipt or transactional signal, or two kinds of signal; **Possible** with only bulk-mail headers or only a verification message.
- Activity hint, for any company: **Looks in use** with a receipt or transactional message in the last 90 days (`ACTIVITY_RECENT_DAYS`); **Looks unused** when nothing has arrived for over 365 days (`ACTIVITY_OLD_DAYS`); otherwise none. It changes nothing the user can do.
- **Keep this:** the user can mark a company to keep. No request is offered for it, and one in progress cannot be approved or sent until it is cleared.
- A sender not in the directory is listed with a placeholder name and no contact. Email delivery services are never listed as companies.
- **(planned)** A company the directory lacks joins the **demand queue**: its domain and a count only, with no link to any person. What people see is suppressed: a count under 5 shows as "fewer than 5" with the domain hidden. Personal-looking domains (gmail.com and similar) are skipped (ADR 0013).
- The company list updates as a scan progresses.
- **Scan again** for every connected inbox, with "Last scanned", the scan limit and **New since last scan**. Keep, Not mine and sent requests are untouched.
- **Automatic rescan** per inbox every 6, 12 or 24 hours or Off (default 24), with a one-time notice. It reads headers only and stops when the inbox is disconnected, its grant is revoked or the account is deleted (ADR 0019).
- **Not mine:** the user can say a company is not theirs, and undo it. It leaves the company list, a draft not sent yet is closed and an unsent follow-up is cancelled. Requests already sent stay in Requests, replies are still checked and no follow-up is offered. A must-keep company cannot be marked. The choice may be forgotten after a disconnected inbox is purged.
- **(planned)** Correcting and merging companies.

**AC**
- F2-AC1: Scan of a 10-year inbox completes in the background and streams progress; the UI never blocks.
- F2-AC2: Rescanning the same inbox does not create duplicates.
- F2-AC3: The user can mark a company "not mine" and it is excluded everywhere.
- F2-AC4: No email body or full subject line is stored. **[OPEN]** whether to store subject text; default is not to.
- F2-AC5: The demand queue holds domains and counts only; nothing in it identifies a user; a count under 5 is shown as "fewer than 5" without the domain; personal-looking domains never enter it **(planned)**.

### F3 — Home / Overview
**Stories**
- As a user I see four numbers (Companies, Money per year, Risk, Control) and "Do this next" actions.

**Rules**
- Actions are ranked: renewals soon, high-risk inactive companies, drafts awaiting approval, replies needing the user, possible leak.
- Today only the actions whose features exist are shown, in this order: reconnect an inbox that lost access, drafts and follow-up drafts to approve, replies to read and requests reported as needing information, follow-ups due, then connect an inbox or choose companies.
- Until F4 and F5 exist, Money and Risk show "Not available yet" and link nowhere. Control counts every request ever sent, and notes how many the user reported erased.
- Navigation holds only what exists: Overview, Requests, Inboxes, Your data.
- Phone and desktop layouts both supported (see design).

**AC**
- F3-AC1: Every number links to its detail screen.
- F3-AC2: Empty states exist for every card (no inbox, scan running, nothing found).

### F4 — Money (Cost) **(planned)**
**Stories**
- As a user I see subscriptions and autopays with yearly total, renewal date and a "looks unused" hint, and a link to cancel.

**Rules**
- "Looks unused" for a subscription is a hint: no recent product emails from that company in the last N days **[ASSUMPTION]** N = 90. It is separate from the company activity hint in F2.
- Never claim certainty. Cancel links come from the company catalog or unsubscribe headers; Erase.me does not cancel for the user in v1. **[OPEN]** scope of cancellation help.

**AC**
- F4-AC1: Total per year is the sum of annualised costs; the calculation method is shown on tap.
- F4-AC2: Each "looks unused" chip carries a text label and an explanation sentence.

### F5 — Exposure / KYC (Risk) and the Aadhaar map **(planned)**
**Stories**
- As a user I see which companies likely hold Aadhaar, PAN, selfie or bank statements, ranked by risk.
- As a user I see an Aadhaar map, and I can say where I gave it, confirm an entry, and record that a company confirmed it.

**Rules**
- Sources are message headers (category and signals) and the user's word. Message bodies and reply text are never read for this (ADR 0006).
- Aadhaar map statuses, each shown with its source:
  - **likely**: inferred from headers.
  - **you-said**: the user's memory that they gave it to this company.
  - **confirmed**: the user checked it themselves, in the account, a form or a document.
  - **company-confirmed**: the user reports that the company's reply confirmed it. Shown as "Reported by you"; never read from reply text.
- No Aadhaar number, part of a number, document or image is stored.
- Other holdings are inferred from category and signals and labelled "likely".
- Risk levels: High (sensitive document and inactive 6+ months), Medium, Low.
- Two flags sit beside the level (ADR 0007): **Needed for your account** (no request is offered) and **May have to keep records** (a request is allowed; the screen says "May have to keep records" and promises no deletion).
- Not in launch scope: an opt-in body scan. It is a possible future experiment, analysed on the user's own device only, and needs its own privacy review.
- The Aadhaar map is built with the rest of F5, in the value-features stage (`docs/ROADMAP.md`).

**AC**
- F5-AC1: No screen states that a company "has" a document as fact; every status shows its source.
- F5-AC2: A company flagged "Needed for your account" or "May have to keep records" never shows a "will delete" message.
- F5-AC3: No Aadhaar number or part of one is stored or accepted in any field.
- F5-AC4: No status is derived from a message body or a reply's text.
- F5-AC5: "company-confirmed" can only be set by the user and is labelled as their report.

### F6 — Approve requests (Control)
**Stories**
- As a user I review a drafted request, edit it, and approve it for sending from my Gmail.
- As a user I can approve a batch, but I see each draft.
- As a user, when a company only takes requests through a web form, I copy the draft there and say that I submitted it.

**Rules**
- The draft is a **polite request, not a demand**, because the rights provisions are notified to commence later. It names the user and the inbox email, says what the company likely or may hold, asks for erasure and optionally a short summary of the data held, hopes for a written reply within 30 days (never a deadline), and says it is also made under any erasure process in the company's privacy policy.
- The section numbers and the commencement date sit in one paragraph behind a verification flag, signed off by the owner on 2026-12-06. If the flag is set back to false, the draft shows an `[OPEN]` line that approval and sending refuse.
- Today the draft comes from a fixed template. **(planned)** Drafting by the AI service, grounded in retrieved legal text with citations (TRD 7), under the same wording rules and gate.
- Templates, legal wording and the company directory are to be managed in a CMS **(planned, ADR 0008)**.
- The user must see To, Subject, Body before sending. The send is a deliberate action.
- Identity details used: name and the inbox email only. No ID numbers are put into requests, and text containing one is refused.
- **Web-form companies:** the draft is copy-only. "Mark as submitted" records it; nothing is sent.
- **Company's own deletion page:** when the directory has one, it is shown before a request by email.
- **Needed for your account:** no request is offered. **May have to keep records (planned):** a request is allowed; the draft acknowledges that records may have to be kept and asks which, why and for how long.
- **Keep this** (F2) blocks approval and sending.
- Send via Gmail API from the user's inbox; replies are followed by the stored thread id. No Gmail label is applied (it would need a scope not requested).
- **Real sending is off by default.** It needs all of: switched on for the environment, verified legal wording, a per-user daily cap, and a directory entry that is not fictional. Real follow-ups also need the follow-up wording signed off. Anything else is a clearly labelled test send or is refused.
- A request can be closed before sending.
- **(planned)** Bounces are detected and surfaced; the company contact is flagged in admin.

**Contacts (planned, ADR 0013).** Users never have to find company contacts themselves.
- A contact has a status: `verified`, `auto_found`, `user_added`, `unknown` or `stale`, with a re-check date (`bounced` also blocks sending).
- A verified contact is due for a check **180 days** after its verified date (a warning; sending continues) and becomes `stale` at **365 days**. **A stale contact blocks sending** until re-checked.
- **No contact is used for sending until it has a source URL and a verified date.**
- Discovery runs for every domain in the demand queue, on public company sites only. It looks on the company's own domain (privacy, grievance and rights pages) and keeps the source URL and snippet. It never builds or guesses an address.
- A company with no verified contact is **not a dead end**: the screen says the contact is being looked for and what happens next (it is reviewed; when verified, the user can create the draft; nothing is sent meanwhile), shows the company's own deletion page if known, and lets the user **add a contact they found**, with its source page. It stays `user_added` until reviewed.
- Users can **report a wrong contact**. Replies, reports, user-added contacts and bounces feed back into the directory.

**AC**
- F6-AC1: No request is ever sent without a recorded user approval event (timestamp, draft hash).
- F6-AC2: A draft edit changes the draft hash and requires approval again.
- F6-AC3: A request sent shows as Sent within 10 seconds, with Gmail thread id stored.
- F6-AC4: If the company's grievance contact is unknown, the draft is blocked and the user is told why; the company joins the demand queue and review **(planned)**.
- F6-AC5: "Needed for your account" companies cannot be drafted, approved or sent. "May have to keep records" companies can, and the screen and draft promise no deletion **(planned)**.
- F6-AC6: A real send is refused unless every real-send condition holds; a test send says that nothing left the computer.
- F6-AC7: A web-form request is never emailed.
- F6-AC8: A contact without a source URL and a verified date, including `auto_found`, `user_added`, `unknown` and `stale`, is never used to approve or send **(planned for the new statuses)**.
- F6-AC9: The no-contact screen says what happens next and offers to add a contact; it never ends without an action **(planned)**.
- F6-AC10: A user-added contact is not usable for sending, by anyone, until reviewed **(planned)**.
- F6-AC11: A user can report a wrong contact, and the report reaches the review queue **(planned)**.
- F6-AC12: A contact verified 365 or more days ago blocks approval and sending; one verified 180 to 364 days ago is marked due for a check and still sends **(planned)**.

### F7 — Tracker, replies, follow-ups, proof pack (Control)
**Stories**
- As a user I see each request's status and progress, and I am prompted when something needs me.
- As a user I get a proof pack I can download.

**Rules**
- Status machine: `drafted → approved → sent → reply_received → (replied_deleted | replied_info_requested | replied_refused) → closed`, with `no_reply` when nothing has arrived by the follow-up day; plus `bounced`. `reply_received` means a message from someone else arrived on the sent thread (found from headers only). The outcome (`replied_*`) is **set by the user**: Confirmed erased, Refused, Needs more info, **Company cited a legal record-keeping reason** **(planned)**, or No answer yet. Erase.me never infers it, and it is shown as "Reported by you". An automatic reply (out-of-office and similar) is recorded with its own "Automatic reply" label; it does not change the status and does not stop the follow-up clock.
- Reply classification **(planned, ADR 0012)**: **off unless the user opts in**, with a consent separate from connecting Gmail, which can be withdrawn at any time. Only then may the AI service read the text of replies **on requests the user sent**: in memory only, never stored or logged. It labels a reply as Deleted, Asked for more information, Refused, or Other; only the label, a confidence score and short signal tags are stored. The label is a suggestion and never replaces the user's reported answer. Without consent, nothing changes: headers only. A privacy review is required before it ships. The user can always open the reply in their own Gmail.
- Low-confidence labels (confidence below 0.7 **[ASSUMPTION]**) go to the admin review queue, which sees signals and never text, and show as "Replied" to the user until confirmed.
- `no_reply` is set on the follow-up day for every sent request with no reply, whether or not a follow-up can be prepared. The list shows reported answers as "Reported erased", "Reported refused" or "Reported: needs information".
- A web-form request is `sent` once the user marks it submitted; its replies are not checked, and its follow-up is copy-only.
- Day-30 rule (`FOLLOWUP_AFTER_DAYS`): if there is no reply at day 30, a "Follow up" is offered, with a hedged draft prepared for the user. The user approves the exact draft, with the same hash approval, idempotency and Keep-this and must-keep checks as the first request. One follow-up per request (`FOLLOWUP_MAX`), shown in the app only, no day-14 nudge.
- **(planned)** Proof pack: a PDF with request text, send time, company contact, replies' labels and timestamps, and a hash of each draft. It contains no email text beyond what the user already approved.

**AC**
- F7-AC1: Status changes are append-only events with actor and timestamp.
- F7-AC2: Day-30 follow-up job is idempotent and runs at least daily.
- F7-AC3: Proof pack can be generated for any request that has been sent.
- F7-AC4: Without the separate consent, no reply text is ever fetched; with it, none is stored or logged, and only replies on the user's sent requests are read.

### F8 — Aliases and leak trace (Trace) **(planned)**
**Stories**
- As a user I create a unique alias per sign-up. If spam arrives on an alias, I see which company may have shared it.

**Rules**
- Needs inbound email infrastructure on `alias.erase.me`. Wording: "may have shared", never "leaked" as fact.
- **[OPEN]** what is kept from mail that reaches an alias (proposed: sender domain, time and a spam flag; no text).

### F9 — Registry and public leaderboard **(planned)**
**Stories**
- As a visitor or user I see which companies reply, how fast, and what people reported about the answer.

**Rules**
- Aggregated from requests. A company's rates are shown only when it has 10 or more requests. Below that: "Not enough requests yet", and no percentage anywhere.
- **Evidence for an answer (ADR 0011):** a user's reported answer counts publicly only if a reply from the company's own domain was detected on that request's thread (headers only). Reply text is never used as evidence.
- Such answers are labelled **"reported by users"**. The word "honored" is never used.
- Definitions: *Replies in* = median days to the first detected reply. *Reported erased* = share of counted requests where the user reported erasure and the evidence rule is met. *No reply detected* = share with no detected reply by day 30.
- A request sent through a web form has no thread, so neither an answer nor silence can be detected: it is not counted in any rate.
- An **automatic reply is not evidence**.
- Every rate is shown with its sample size and date range.
- No individual user or request is identifiable. No names in the aggregate.
- Landing page and in-app Registry read the same data. Until real data exists, the landing page shows clearly labelled sample data.

**AC**
- F9-AC1: A company with 9 requests shows no percentage anywhere (UI and API).
- F9-AC2: The API never returns per-request data to the public endpoint.
- F9-AC3: A reported answer with no detected reply from the company's domain on the thread changes no public number.
- F9-AC4: Every reported answer is labelled "reported by users"; "honored" appears in no UI string or API field.

### F9b — Public response record and compliance methodology (landing page and Registry)

**Purpose.** The leaderboard is also a public survey of how companies respond to erasure requests made under the DPDP Act. It must be defensible.

**What it measures, and what it does not.** Erase.me measures how companies *respond to requests sent through Erase.me*. It does **not** certify, audit or rate legal compliance. A company is never labelled "compliant" or "non-compliant". Compliance is a legal conclusion that only the Data Protection Board or a court can reach.

**Public labels (use these, not "compliant"):**
- "Reported erased · reported by users"
- "Reported refused · reported by users"
- "Reported: asked for more information · reported by users"
- "Replied, no answer reported"
- "No reply detected after 30 days"
- "Company cited a legal record-keeping reason · reported by users" (the user's own outcome; shown only for companies with 10 or more requests in total, under the same evidence rule)
Page title wording: "How companies respond to deletion requests". Avoid "honored", "violating", "non-compliant", "illegal".

**Methodology rules (all mandatory):**
0. Evidence: a reported answer counts only with a detected reply from the company's own domain on the thread (F9, ADR 0011).
1. Minimum sample: a company is shown only with 10 or more requests from at least 5 distinct users **[ASSUMPTION]**. Below that: "Not enough requests yet".
2. Show the count behind every rate ("based on 23 requests") and the date range. Round percentages to whole numbers.
3. Time window: rolling 12 months, plus all-time on the methodology page.
4. Count a request only if it was approved and sent by a real user, and the company had the full 30 days (or replied earlier). Requests younger than 30 days with no reply are "In progress", not "No reply".
5. Exclude requests where the grievance contact bounced or was wrong (that is our failure, not the company's) and requests the user cancelled. Show the exclusion counts on the methodology page.
6. A user's report that the company cited a legal record-keeping reason is shown under its own label, never counted as a failure. "May have to keep records" companies are not ranked as failing when they refuse.
   Outcomes are users' reports, never published as facts about a company: always with "reported by users", the sample size and the dates.
7. Label as "self-selected sample": results reflect Erase.me users, not all customers.
8. A visible methodology page is linked from every leaderboard view: definitions, thresholds, exclusions, limitations, version, last updated.
9. Before the DPDP provisions on data principal rights are in force (about 13 May 2027, section 13), say so on the page; do not imply a legal deadline has been missed.
10. No individual user, request or email content is ever published.

**Right of reply and corrections:**
- Companies can claim their listing with a verified work email, add a public statement (shown beside their record, clearly marked as company-provided), and report an error.
- A corrections process: report → review in admin within 7 days **[ASSUMPTION]** → correct or reply. Corrections are logged and the methodology version is bumped when rules change.
- Data is recomputed from underlying request events, so a correction changes the number everywhere.

**Legal safeguards:**
- Facts only, stated neutrally, with the method. No adjectives about companies.
- Legal review of the methodology, the disclaimer text and the takedown/correction process before the leaderboard is public. This is a defamation and unfair-trade-practice risk if wrong.
- Disclaimer on every view: "Based on requests sent through Erase.me. This is not a legal finding or a compliance rating."

**Government and compliance angle (not a product feature, not in launch scope):** the aggregated, anonymised record could be shared with the Data Protection Board or researchers as a report. Only share with a documented data-sharing basis and legal review.

**AC**
- F9b-AC1: No UI string or API field uses "compliant", "non-compliant", "violating" or "illegal".
- F9b-AC2: Every rate shows its sample size and date range; none shows below the threshold.
- F9b-AC3: The methodology page is reachable from the landing leaderboard, the in-app Registry and each company page, and shows the methodology version.
- F9b-AC4: A company statement and a correction request are visible to admins; an accepted correction recomputes the stats.

### F10 — Marketing landing page **(planned)**
The consumer landing page (erase.me). It is separate from the portfolio site (F13).

Sections: sticky nav, hero with animated product card, results band with scroll counters, interactive "See it work" demo (4 steps), stacked feature cards (Find, Cost, Risk, Control, Trace), leaderboard with tabs (Best, Slowest, Never replies), privacy section, FAQ, final CTA, footer.
Rules: content visible by default; animations are progressive enhancements; respects `prefers-reduced-motion`; no layout shift; sample data is labelled.
AC: Lighthouse accessibility and best-practices at 95+ **[ASSUMPTION target]**; the page works with JavaScript animations disabled.

### F11 — Admin (admin.erase.me) **(planned)**
Screens: Overview, Performance, Requests, Operations, Contact review, Support inbox, Ticket detail, Companies (directory CMS), Content (CMS), Users, Look up a user, Roles, Audit log.
Capabilities:
- Overview: test cohort stats, needs-attention queue, request status distribution, system health.
- Performance: how the product and its jobs are doing (section 10 measures and system health). **[OPEN]** exact measures.
- Requests: filter, review low-confidence labels, mark bounced, see follow-ups due, fix contacts. **Admin never sends a request or follow-up**: only the user approves and sends (4.3.1).
- Operations: queues and background jobs, bounces, stuck or unknown-outcome sends. **[OPEN]** full scope.
- Support inbox and tickets: queue, assign, reply, solve, saved replies, including reports raised from the app. Support agents work inside admin.
- Directory CMS: companies with grievance contact or web form, source, verification date, own deletion page, the two retention flags, request count, share reported erased (hidden under 10).
- Content CMS: request templates and legal wording, versioned; unverified wording cannot be published for sending.
- Contact review (ADR 0013): the queue of found, user-added and reported contacts, each with its source URL and snippet; approve, edit or reject. Approving records the verified date.
- Coverage, in Performance: the most wanted missing companies and the share of user companies with a verified contact, as counts only.
- Users: masked IDs and emails; **reveal** requires a reason and is logged; reveal expires after 10 minutes.
- Roles: who can do what. **[OPEN]** final list (start: Owner, Operator, Support agent).
- Audit log: every **view** and change of user data by people and jobs. Append-only. Exportable.
Rules: SSO with 2FA and IP allowlist; roles enforced in the API; masked by default; admins can never read email content because it is not stored.

**AC**
- F11-AC1: Every admin view of a user's data writes an audit entry before the data is returned.
- F11-AC2: No admin route can send a request or a follow-up.
- F11-AC3: Publishing legal wording is an owner action, logged, with a version.
- F11-AC4: Approving, editing or rejecting a contact is logged; only approval with a source URL and date makes it `verified` **(planned)**.
- F11-AC5: Coverage and the demand queue show no personal data and no suppressed counts **(planned)**.
- F11-AC6: For a domain held by fewer than 5 users, the contact review queue shows the domain with no count and no user **(planned)**.

### F12 — Support: help center, report a problem, tickets **(planned)**
Screens: Help home, Docs article, Guides/blog listing, Report a problem (raise a ticket), My tickets; the support inbox is in admin (F11).
- Docs and guides are static content (Markdown/MDX) with search.
- "Report a problem" is reachable from the app and the help centre. **[OPEN]** whether it opens a ticket or sends email at first.
- Raising a ticket requires sign-in. Ticket has topic, subject, details, optional request id. A warning says never to include passwords, OTPs or ID numbers.
- My tickets shows only the user's own tickets and the thread. Replies also go by email.
- Ticket handling happens only in admin.
AC: a ticket is visible to its author and to authorised admin roles only.

### F13 — Portfolio site (product.erase.me) **(planned)**
The public product website about how Erase.me is built: case study, roadmap, research and build log. It is separate from the consumer landing page (F10).

Pages: Home, Roadmap, Research, Case study, Build log (with decisions).
- Static, no login, no tracking.
- Interviews are published only with written consent, anonymised, as themes and short quotes; no raw transcripts.
- Only real numbers; sample content labelled.

### F14 — Installable web app (PWA)

**Stories**
- As a user on Android, iPhone or desktop I can install Erase.me to my home screen or desktop and open it like an app, without an app store.
- As a user I get notified when something needs me, even if I have not installed it.

**Rules**
- The user app (app.erase.me) is installable. Admin and the product site are not required to be installable. support.erase.me is installable too **(planned, roadmap 4.6)**, with the same no-personal-data caching rule.
- App name "Erase.me", short name "Erase", standalone display, theme colour `#2F55F4`, background `#F5F6F8`, start URL `/`, icons 192, 512 and maskable.
- The service worker caches only the static app shell (pages' structure, fonts, icons) and an offline page. It never caches API responses or any personal data. On logout everything is cleared except the public offline page and its files, so the offline screen still works.
- An offline screen explains that connection is needed and shows no stale personal data.
- iPhone has no automatic install prompt: show a short in-app hint ("Tap Share, then Add to Home Screen") once, dismissible, not repeated more than once every 30 days.
- Notifications: email is the primary channel and always sent. Web push is optional, opt-in only after the user has sent a request, and contains no personal content (for example "A company replied. Open Erase.me."). On iPhone, push works only for the installed app on supported iOS versions.
- Google sign-in and the Gmail connect flow must work in the installed (standalone) app on Android and iPhone, with a fallback that opens the system browser if the flow is blocked.

**AC**
- F14-AC1: Lighthouse PWA checks pass (installable, manifest valid, service worker registered) on app.erase.me.
- F14-AC2: With the network off, the app opens to the offline screen and shows no personal data.
- F14-AC3: After logout, no personal data exists in Cache Storage, IndexedDB or localStorage.
- F14-AC4: Sign-in and inbox connection succeed in the installed app on a real Android phone and a real iPhone.
- F14-AC5: A push notification never contains company names, email addresses or request text.

### F15 — Your data and account deletion
**Stories**
- As a user I see what Erase.me holds about me and can delete it.
- As a user who changes my mind I can undo within a set time, or delete at once.

**Rules**
- A "Your data" screen says what is held, what deleting does, and what is not touched: copies of sent requests in the user's own Gmail, and requests already sent to companies.
- "Delete my data" starts an undo period (`ACCOUNT_PURGE_AFTER_DAYS`, 7). At once Google is asked to remove access to each inbox; reply checks, follow-ups and sending stop; only "Your data" works.
- If Google does not confirm removal, the user is told to remove access in their Google account settings.
- Undo restores the account and its data; inboxes must be connected again. "Delete now" skips the wait.
- After the period only a record with no personal data remains.
- **(planned)** "Download my data": the user can download the companies list and the request history Erase.me holds about them. **[ASSUMPTION]** a CSV or JSON file made on demand and not kept; request history includes the approved text, statuses, dates and the user's own reported answers; no tokens or internal identifiers. **[OPEN]** whether it works during the deletion undo period.

**AC**
- F15-AC1: During the undo period nothing is checked, drafted or sent for the user.
- F15-AC2: Undo works inside the period and not after it.
- F15-AC3: After deletion no email address, name or Google id, nor a hash of one, remains.
- F15-AC4: Deleting one user's data changes no other user's data.
- F15-AC5: The screen says that Gmail copies are not touched, before and after deletion.
- F15-AC6: A revoke that Google did not confirm is shown to the user.
- F15-AC7: The download contains the companies list and request history of that user only **(planned)**.
- F15-AC8: The download contains no token or secret, and no copy of it stays on the server **(planned)**.

---

## 8. Data the product handles

| Data | Stored? | Notes |
| --- | --- | --- |
| Google account id, email, name | Yes | For sign-in |
| Gmail OAuth refresh tokens | Yes, encrypted | Revoked on disconnect/delete |
| Sender domain, company, category, first/last seen, signal types | Yes | Per user |
| Email bodies, attachments, full subject lines | No | Processed transiently only |
| Request drafts and approved text | Yes | User-approved content |
| Reply metadata: message id, time, sender domain, whether automatic | Yes | Subject and address not stored |
| Reply text | No | Fetched only with the opt-in of F7, held in memory, never stored |
| Consent to read replies: when given and withdrawn | Planned | |
| The user's reported answer; follow-up drafts | Yes | Their own report and approved text |
| Reply label, confidence, signal tags, timestamp | Planned | Only with the opt-in (ADR 0012) |
| Aadhaar map status, source and date per company | Planned | No number, document or image |
| Directory demand: domain and count | Planned | No link to a person; small counts suppressed |
| Company contacts: address or form, source URL, snippet from the company's page, status, dates | Planned | Business contacts only |
| User-added contacts and wrong-contact reports | Planned | Linked to the account for abuse handling and removed with it; users are told not to add a person's private address |
| Support ticket text | Yes | User-provided |
| Audit log | Yes | No personal content, only references |

Retention: "Delete my data" (F15) can be undone for 7 days (`ACCOUNT_PURGE_AFTER_DAYS`), or the person can choose "Delete now". After that all personal data is deleted; only a tombstone row with no personal data (no email and no hash of it) remains. Detected companies are deleted 30 days after an inbox is disconnected (`INBOX_RETENTION_DAYS`), except those a request was made about, which stay with the inbox address removed. Closed requests are kept unless `REQUEST_RETENTION_DAYS` is set. If aggregated registry counts are built, they must be anonymised and may outlive an account.

## 9. Launch scope

Every feature in this PRD is in launch scope, including the admin platform, the content and directory CMS, support, the Aadhaar map and the public websites (ADR 0010). Nothing waits for a trigger. Launch happens only when everything is built and the gates in section 5 are met. Build order and dependencies are in `docs/ROADMAP.md`.

| In scope | Needs first |
| --- | --- |
| Money (F4) | Scan |
| Risk, KYC and the Aadhaar map (F5), "May have to keep records" | Scan; reviewed wording |
| Aliases and leak trace (F8) | Inbound mail on its own domain |
| Admin platform and CMS (F11) | Thin slice |
| Contacts intelligence (F2, F6, F11) | Directory CMS; **before test users** |
| Screens matching the boards (4.5) | Boards confirmed and fixed |
| Support (F12) | Admin |
| Landing page (F10), portfolio site (F13) | Legal pages; real numbers for results |
| Registry and methodology (F9, F9b) | Reply detection, admin, legal review; 10+ requests before any rate |
| Hindi | Final English wording (after it, not before) |

Not in launch scope:
- Opt-in, on-device body scan for the Aadhaar map: a future experiment needing its own privacy review (ADR 0006).
- The non-goals in 4.2.
- Sharing the public record with government or researchers (F9b).
- Calendar and Drive connectors (ADR 0015).

## 10. Success metrics (proposals to adjust after Phase 0)

| Metric | Definition | Target |
| --- | --- | --- |
| Activation | Invited users who connect a Gmail | ≥ 60% |
| Time to first request | Connect → first request sent | ≤ 15 min median |
| Requests per user | Sent requests per active user | ≥ 3 |
| Reply rate | Companies replying within 30 days | Track, no target |
| Reported erasure rate | Replies the user reported as confirming erasure | Track, no target |
| Approval-before-send | Requests with a recorded approval | 100% (hard requirement) |
| Draft edit rate | Drafts edited by user before sending | Track |

Report real numbers, including bad ones.

## 11. Risks

| Risk | Mitigation |
| --- | --- |
| Gmail restricted scope needs Google verification and a security assessment | Test users run in test mode; launching beyond 100 users needs verification, planned in the hardening stage |
| Companies ignore requests | Still a finding; the follow-up and registry are the product |
| Users do not trust inbox access | Read-only, explicit panel, no email text kept, easy disconnect |
| A wrong DPDP date or section in copy | Use only the dates verified in section 13, with "about" where the notice gives no calendar date; the citation stays gated until the owner has read it |
| Admin/support access to personal data | Least privilege, masking, reasoned reveal, audit log |
| Leaderboard read as a legal compliance finding; defamation or unfair-practice claims | Measure responses, not compliance; neutral labels; methodology, right of reply, corrections, legal review before going public |
| Misclassification of replies | Confidence threshold, human review, user can see the original in Gmail |
| Wrong grievance contact | Source URL and verified date required, review queue, re-check dates, user reports, bounce detection |
| A large launch scope delays all evidence | Make the thin slice real first; keep the gates; publish what each gate shows |

## 12. Open questions

1. ~~When the exposure profile is visible.~~ Decided: with F5, in the value-features stage.
2. ~~Whether Aliases ship at first launch.~~ Decided: yes (ADR 0010).
3. ~~Retention after inbox disconnect.~~ Decided: 30 days (section 8).
4. Own RAG over a curated legal corpus versus a small fixed legal context (current plan: curated corpus in `services/ai/data`).
5. Cancellation help scope (links only versus guided steps).
6. ~~DPDP commencement dates.~~ Verified from the Gazette (section 13). These dates do not describe the Data Protection Board complaint process, which is still to be checked before any copy mentions it.
7. Whether companies should be able to see their own (private) record before the public listing goes live. Settled in roadmap item 10.4 (company statements and corrections).
8. ~~Reply handling.~~ Decided: opt-in, memory only (ADR 0012).
9. ~~Aadhaar map stage and statuses.~~ Decided: F5, ADR 0006.
10. ~~Registry evidence.~~ Decided: ADR 0011; automatic replies are not evidence.
11. ~~Which website.~~ Decided: F13 is the portfolio site, F10 the consumer landing page.
12. Admin: measures for "Performance", scope of "Operations", the role list; and whether "Report a problem" starts as email.
13. ~~Gate 0 and the build.~~ Decided: it blocks test users and claims, not the build.
14. ~~Hindi.~~ Decided: in scope, after the English wording is final.
15. ~~Contacts rules.~~ Decided: discovery for every queued domain; "fewer than 5" suppression; the review queue shows a domain held by fewer than 5 users with no count and no user; check due at 180 days, stale and blocking at 365. Still open: whether a "wrong contact" report pauses sending (ADR 0013).
16. ~~Authoritative boards.~~ Decided: `docs/design/source` (4.5).

## 13. Legal and compliance notes (not legal advice)

**DPDP Rules, 2025: commencement** (verified by the owner, recorded 2026-11-29). Notification G.S.R. 846(E), dated 13 November 2025, Gazette ID CG-DL-E-14112025-267650. Under rule 1:

| Rules | Start | Date |
| --- | --- | --- |
| 1, 2 and 17 to 21 | On publication | - |
| 4 | One year after publication | - |
| 3, 5 to 16, 22 and 23 | Eighteen months after publication | 13 May 2027 |

**Rule 14** (in the eighteen-month group): companies must publish how a Data Principal can make a rights request, and the period for responding to grievances is not to exceed 90 days.

**DPDP Act, 2023: commencement** (verified from the Gazette by the owner on 2026-11-29). Notification G.S.R. 843(E), dated 13 November 2025, Gazette ID CG-DL-E-14112025-267647.

| Sections of the Act | Start | Date |
| --- | --- | --- |
| 1(2), 2, 18 to 26, 35, 38 to 43, 44(1) and 44(3) | On publication | - |
| 6(9) and 27(1)(d) | One year after publication | - |
| 3 to 5, 6(1) to 6(8) and 6(10), 7 to 10, 11 to 17, 27 except 27(1)(d), 28 to 34, 36, 37, 44(2) | Eighteen months after publication | About 13 May 2027 (the notice gives no calendar date) |

The rights provisions (sections 11 to 14) are in the eighteen-month group: write **"about"** with that date. `STATUTE_CITATION.verified` was set to true by the owner on 2026-12-06 with the paragraph in `draft-citation.ts`; if it is set back to false, drafts carry no section number or date.

- Section 12 of the DPDP Act, 2023 covers the right to correction and erasure; Section 13 the right of grievance redressal. Verify current text and rule status before publishing copy.
- Erase.me itself processes personal data and must act as a careful data fiduciary/processor: consent, purpose limitation, data minimisation, security safeguards, breach process, grievance contact for Erase.me itself, privacy policy and terms before any external user.
- Keep a legal/privacy review step before the first non-test user.
