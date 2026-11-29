# Board updates needed

2026-11-29. The boards in `source/` were **not edited**. This lists what to change so they match PRD 1.7, TRD 1.7 and ADRs
0006–0014. "Old" text is quoted from the boards. Replacement text marked "app" is what the built app already says; check the
exact strings in `apps/web` when drawing. All names and figures on boards stay sample data.

Priority: **P1** wording that breaks PRD 4.4 or promises something untrue · **P2** screens and states already built that boards
do not show · **P3** boards for features not built yet. All of them are in launch scope (ADR 0010).
A board is fixed **before** its screen is built or aligned (ADR 0014). The source is `source/` (index and precedence: `BOARDS.md`).
Section 3 is roadmap D.5; section 4 is D.6.

## 1. Rules for every board

| Change | Detail |
| --- | --- |
| Public record | Never "honored" or "Who honors deletion": use "How companies respond to deletion requests" and "reported by users", with sample size and dates; no percentage under 10 requests |
| Reported answers | "Deleted" → "Reported erased"; "Confirmed deletion" and "confirmed deleted" → "Reported by you · erased"; add "Refused" and "Needs information" in the same reported form |
| Follow-up | "Chase now" → "Follow up"; no follow-up before day 30; one only; "ready to send" → "ready for your review"; never "automatically" |
| Holdings | "hold your Aadhaar" → "likely hold your Aadhaar"; "holds your data" → "likely holds your data" |
| Connection | Remove bare "Read-only". Say that permission to send is asked for and used only after approval |
| Must keep | Replace "Must keep" and "keep records by law" with one of: "Needed for your account" (no request button) or "May have to keep records" (request allowed, no promise) |
| Request text | Replace demand drafts ("Please erase … under Section 12 … Please confirm within 30 days.") with the polite request; section numbers only inside the gated paragraph |
| Navigation (app boards) | Built items only: Overview, Requests, Inboxes, Your data. Money, Exposure, Aliases, Registry marked "planned" or removed until built |
| Confidence and activity | "Likely" / "Possible"; "Looks in use" / "Looks unused" |

## 2. Existing boards that must change

### Landing and phone app

| Board | P | Change exactly |
| --- | --- | --- |
| Main | 1 | Headline "…Then make them delete it." → "…Then ask them to erase it."; "holds your data" → "likely holds your data". "Read-only Gmail access. Nothing is sent until you approve it." → "Only message headers are read. Nothing is sent until you approve it." Cards: "hold Aadhaar" → "likely hold Aadhaar"; "deleted" → "reported erased". Demo: "From connected inbox to confirmed deletion" → "From connected inbox to the company's answer"; rows "Deleted" → "Reported erased"; "2 must keep by law" → "2 may have to keep records"; "Day 21 of 30 · no reply yet" keeps, without any chase action; draft samples use the polite request; "chase" copy → "a follow-up is ready for your review on day 30"; proof pack and leaderboard marked "planned"; leaderboard "Confirmed deletion" and "honored" → "Reported erased · reported by users"; "Spot who leaked your email" → "See who may have shared your email" (marked planned) |
| Connect | 1 | "Read-only access. We keep company names, not email text." → app consent panel: What we read / What we keep / What we use later / What we never do, shown before Google's screen. Add scan failure with "Try again", disconnect confirmation, reconnect-needed state, five-inbox limit. "Step 1 of 2" and "What we will show first": remove, or mark planned |
| Home | 1 | "312 companies hold your data" → "312 companies likely hold your data". Risk tile "hold your Aadhaar" and Money tile → "Not available yet". Control tile "2 confirmed deleted" → requests sent, with "2 reported erased" beneath. Actions in the built order: reconnect inbox; approve drafts and follow-ups; read replies / needs information; follow-up due; connect inbox or choose companies. Remove "Cancel …", "Remove your Aadhaar", "TicketLy may have leaked you". "5 requests sent · 2 confirmed" card → "Reported" wording. Add company list with Likely/Possible, Looks in use/unused, "Keep this" |
| Money | 3 | Navigation rule only; mark planned. Keep "Looks unused" hint text |
| KYC | 3 | Redraw as the Aadhaar map (section 4). Title line "8 companies likely hold your Aadhaar" stays hedged; replace group "May need to keep records" and chip "Must keep" with the two flags; "May have to keep records" rows keep a request button |
| Approve | 1 | New draft text (polite request); gated paragraph shown as an open item while unverified. "Horizon Bank · May keep records by law · Skipped" → selectable row tagged "May have to keep records" (planned) and a separate non-selectable "Needed for your account" row. "Skip" → keep, and add "Keep this". Risk chips and "Riskiest first": mark planned with F5. Add web-form row ("copy and submit yourself"), company's own deletion page, no-contact reason, test-send notice |
| Tracker | 1 | Stats and rows "Deleted" → "Reported erased"; "Confirmed deletion · Nov 9" → "Reported by you · Nov 9". "Day 21 of 30 · follow-up ready / Chase now" → a day-30 "Follow up" banner. "Asked for ID proof · reply needed" → "Reply received · open it in Gmail" (the app does not read replies). "Who honors deletion" link → "How companies respond"; it and the proof pack: mark planned. Add the states in section 3 |
| Leak | 1 | Chip "Leaked" → "May be shared". "4 other users report the same." → remove (no such data). Mark planned |
| Registry | 1 | Title "Who honors deletion" → "How companies respond to deletion requests"; "% honored" → "% reported erased · reported by users"; show request count and date range; add methodology link. Mark planned |

### Desktop app

| Board | P | Change exactly |
| --- | --- | --- |
| Desktop (overview) | 1 | Same tile, action and wording changes as Home. Sidebar per rule. KYC, Requests and Subscriptions panels: mark planned or replace with company list. "Deleted" → "Reported erased"; "1 must keep" → the two flags. "Review 6 drafts" header action: keep, planned |
| DesktopRequests | 1 | "5 sent · 2 confirmed deleted" → "5 sent · 2 reported erased". Banner "Day 21 … Chase now" → day-30 "Follow up". Tabs "Deleted 2" → "Reported erased 2". "Day 30 follow-ups are prepared automatically" → "On day 30 a follow-up draft is ready for you to review. Nothing is sent without you." Side panel draft: polite request. Proof pack: planned. "Who honors deletion" → "How companies respond", planned |
| DesktopConnect | 1 | "Read-only. Takes about a minute." and "Access is read-only." → consent panel text. "What we never do" keeps "without your approval". Sidebar per rule; add "Disconnect" confirmation |
| DesktopMoney | 3 | Sidebar; mark planned |
| DesktopKYC | 3 | Aadhaar map desktop (section 4). "Who may still hold…" stays; "Inactive for 6+ months" keeps; "Must keep" row and "About must keep" note → two flags with their texts. "Send 4 requests" → "Review 4 drafts" (batch approval still shows each draft) |
| DesktopLeak | 1 | "so you can see who leaked it" → "so you can see who may have shared it". "Likely leak found" keeps ("likely"). Mark planned |
| DesktopRegistry | 1 | Title → "How companies respond to deletion requests"; "How companies have treated everyone who asked before you" → "What people using Erase.me reported". Column "Honored" → "Reported erased". Footnote → "Reported by users. An answer is counted only when a reply from the company's own domain was detected." Add request counts and date range. Mark planned |

### Admin

| Board | P | Change exactly |
| --- | --- | --- |
| All admin | 3 | Navigation: Overview, Performance, Requests, Operations, Support inbox, Companies, Content, Users, Look up, Roles, Audit log |
| AdminOverview | 3 | "Deleted" → "Reported erased"; "6 day-30 follow-ups ready to send" → "6 follow-ups waiting for their users" |
| AdminRequests | 3 | Remove "Send day-30 follow-ups (6)" (admin never sends). "Deleted" / "Confirmed in writing" → reported wording. Classifier review panel: mark Phase 3, "Confirm Deleted" → "Confirm label: erasure". "Day 14" rows: remove the day-14 idea |
| AdminAudit | 3 | "Send follow-up · Day 14 reminder" by a job → "Prepare follow-up draft"; add a "Views" filter, since views are logged |
| AdminCompanies | 3 | Add channel (email or web form), source, verified date, own deletion page, the two retention flags; "Honored" column → "Reported erased · by users" |
| AdminTicket, AdminTickets | 3 | Rename to "Support inbox"; show source (help centre or in-app report). Saved reply "Why a company must keep records" → "Why a company may keep records"; "Asking for a proof pack": planned. Reply text "We will prepare a follow-up for day 30" → "A follow-up draft will be ready for you on day 30" |
| AdminUsers, AdminLookup | 3 | No wording change; add role shown and the "view logged" notice |

### Help centre and product site

| Board | P | Change exactly |
| --- | --- | --- |
| SupportArticle | 1 | "We ask for a written reply within 30 days." → "The draft hopes for a written reply within 30 days." "We sort the reply … Deleted, Asked for more information, Refused or No reply" → "Open the reply in Gmail and tell us what it said." "Some companies may have to keep records" keeps; add "Needed for your account". "Day-30 follow-ups" keeps, add "you approve it". "Delete your account" → F15: 7-day undo, Delete now, Gmail copies untouched. Proof pack: planned. Add "Web-form companies" |
| SupportHome | 1 | "Why a company may refuse or keep some records" keeps; add "Your data and deleting it", "Report a problem"; Money topic marked planned |
| SupportNewTicket | 3 | Title "Report a problem"; keep the no-IDs warning |
| SupportMyTickets | 1 | "Companies are asked to reply within 30 days" → "The request hopes for a reply within 30 days"; "We will have a follow-up ready" → "A follow-up draft will be ready for your review" |
| SupportBlog | 3 | None found; re-check when built |
| ProductHome | 1 | "Erase.me finds who holds your data and asks them to delete it." → "…who likely holds your data and helps you ask them to erase it." Update "Where it stands" |
| ProductRoadmap | 2 | Replace with `docs/ROADMAP.md`: same four phase names and gates, plus where the build stands and what moved earlier (follow-ups, tracking, account deletion) |
| ProductResearch | 1 | "Willingness to chase a company" → "Willingness to follow up with a company" |
| ProductCaseStudy, ProductLog | 3 | None required |

## 3. New boards: screens and states already built (P2)

Draw each at phone (390) and desktop (1440). Reference captures: `docs/audit/app/` (local only).

1. **Sign-in**, including the open-in-browser fallback for the installed app.
2. **Empty states**: no inbox; scan running; nothing found; no requests; scan failed with retry.
3. **Draft results**: made, skipped with reason, blocked (no contact, Needed for your account, kept).
4. **Review and send**: draft; edited (needs approval again); approved; sending; sent with "Sent." confirmation; test send; real sending refused; open legal item; send outcome unknown; closed.
5. **Web-form request**: copy, form link, "Mark as submitted", submitted.
6. **Request states**: sent and waiting; automatic reply (separate label); reply received (metadata only, open in Gmail); no reply (day 30).
7. **Report an answer**: Confirmed erased / Refused / Needs more info / Company cited a legal record-keeping reason (planned) / No answer yet; shown "Reported by you" with date; change it.
8. **Follow-up**: not due; due ("Follow up"); draft; approved; sent; web-form follow-up; blocked with reason; already used.
9. **Requests list**: filters "Reported erased", "Reported refused", "Reported: needs information"; link to Review and back.
10. **Your data**: what is held; what is not touched (Gmail copies, requests already sent); "Delete my data" confirmation.
11. **Deletion pending**: date, Undo, Delete now (with confirmation), "We could not confirm that Google removed access" with where to remove it, paused notice.
12. **Deleted**: final screen.
13. **Retention note**: a reusable block on Your data, Connect and the disconnect dialog: "Delete my data: 7 days to undo, or delete now. After disconnecting an inbox, companies found there are removed after 30 days, except those you made a request about. Copies in your Gmail are not touched." Variants for each place.
14. **PWA**: offline (also after sign-out), update available, iPhone install hint.

## 4. New boards: planned features (P3)

1. **Aadhaar map** (phone and desktop): companies grouped or filtered by status **likely** (from headers), **you-said** (your memory), **confirmed** (you checked the account, a form or a document), **company-confirmed** ("Reported by you": the company's reply confirmed it); each chip with text, not colour alone, and its source and date; actions "I gave it to them", "I confirm", "They confirmed it", "Remove"; both retention flags; empty state; a limits note ("Built from message headers and what you tell us. A company not listed is not shown to be clear."). No number field anywhere. **No body-scan control.**
2. **Reply reading consent** (separate from Connect): what is read (replies on requests you sent), that it stays in memory and is never stored, off by default, turn off any time; the suggested label beside, never replacing, your own answer. The consent panel line "We do not open message bodies" must say the exception.
3. **"May have to keep records" request**: row, draft with the extra line, no promise.
4. **Admin**: Performance; Operations; Content CMS (list, edit, version history, unverified and published states); Company edit (directory CMS); Roles.
5. **Support**: in-app "Report a problem" entry and confirmation.
6. **Proof pack** preview, **bounce** state, **notification** settings, **privacy policy, terms and grievance contact** pages.
7. **Contacts, app** (ADR 0013): contact verified (status, source, checked date); no verified contact ("being looked for", what happens next, own deletion page, "Add a contact you found"); add-contact form with source page and a warning not to add a person's private address; added and waiting for review; "Report a wrong contact" and confirmation; stale.
8. **Contacts, admin**: review queue (source URL, snippet, approve, edit, reject); demand queue; coverage in Performance; AdminCompanies gains the contact statuses and re-check date.
9. **"Not mine"**: control, confirmation, "Not mine" list with undo.
10. **"Download my data"** on Your data (F15), with what the file contains.
