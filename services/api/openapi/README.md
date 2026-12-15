# API contract

`openapi.json` is the contract for the core API (OpenAPI 3.1). It is **generated** from the zod schemas in `src/contract/` and checked in. Do not edit it by hand.

```
pnpm --filter @erase/api openapi:generate     # rewrite openapi.json after changing a schema or a route
pnpm --filter @erase/api openapi:check        # fails if the committed file is out of date (CI runs this)
pnpm --filter @erase/contracts generate       # regenerate the TypeScript types from it
```

Adding or changing an endpoint means: change the schema in `src/contract/schemas.ts`, add or edit the operation in `src/contract/routes.ts` (with a fictional example), regenerate both files, and commit them. Tests fail if a served `/v1` route is missing from the document (or the reverse), if a real response does not match its documented schema, or if an error `code` is returned that the document does not list for that operation.

Examples use fictional companies and `example.com` addresses only. Nothing here is personal data.

## Calling the API

- **Session.** Sign in through the browser at `GET /v1/auth/google/start`. The `erase_session` cookie (HttpOnly) identifies the user. Send every call with credentials included.
- **CSRF.** Every POST, PUT, PATCH and DELETE needs the `x-csrf-token` header (the `csrfToken` from `GET /v1/me`) and a browser `Origin` that is the web app. `@erase/api-client` does both.
- **Idempotency.** `POST /v1/requests/{id}/send` needs an `Idempotency-Key` header. Make one key per "send" action and reuse it for every retry.

## Errors

Failures are RFC 9457 problem details (`application/problem+json`):

```json
{ "type": "urn:erase:problem:draft_changed", "title": "The draft changed", "status": 409,
  "code": "draft_changed", "detail": "The text you approved is not the latest version. Review it again.",
  "instance": "/v1/requests/req_.../approve", "requestId": "..." }
```

Branch on `code`. `title` and `detail` are sentences for a person; they never contain draft text, addresses or tokens. Three codes carry extra fields: `use_form` (`formUrl`, `selfServeUrl`), `draft_unsafe` (`findings`, kinds only) and `validation_failed` (`errors`: path and rule, never the submitted value).

| Status | Code | Meaning and what to do |
| --- | --- | --- |
| 400 | `validation_failed`, `malformed_request` | The request did not match the schema. Fix it. |
| 400 | `idempotency_key_required`, `idempotency_key_invalid` | Send a well-formed `Idempotency-Key` on send. |
| 401 | `unauthorized` | Not signed in. Go to sign-in. |
| 403 | `forbidden` | Missing or wrong CSRF token, or a request from another origin. Refresh the token from `GET /v1/me` once. |
| 403 | `deletion_pending` | The person asked to delete their data and the undo period has not ended. Only `GET /v1/me`, `DELETE /v1/me` and the `/v1/me/deletion` routes work; everything else, including sending, answers this. Show the “Your data” screen and offer Undo. |
| 404 | `not_found` | No such resource for this user. Another user's resource looks the same. |
| 409 | `draft_changed` | **Stale hash.** The draft changed since the person saw it (edit, or approve with an old `draftHash`). Reload the request and show the latest version. |
| 409 | `send_permission_missing` | **Gmail has not allowed sending** from the inbox this company was found in. Tell the person to reconnect Gmail on the Inboxes page and allow sending. |
| 409 | `use_form` | **Web-form company.** It cannot be sent by email. Show the draft to copy and link to `formUrl`. |
| 409 | `followup_not_due` | **Too early.** The follow-up is offered `FOLLOWUP_AFTER_DAYS` (30 by default) after the message was sent. The `detail` gives the date; `followup.dueAt` has it too. Show it as a date, not as a fault of the company. |
| 409 | `followup_limit_reached` | The request has had its follow-ups (`FOLLOWUP_MAX`, one by default), or follow-ups are switched off. Do not offer another. |
| 409 | `not_pending_deletion` | `POST /v1/me/deletion/undo` when no deletion is pending. |
| 409 | `undo_window_closed` | `POST /v1/me/deletion/undo` after the undo period. The data is being or has been deleted. |
| 409 | `not_a_form_request` | **Email company.** `POST /v1/requests/{id}/submitted` is only for a web-form company. Offer to review, approve and send the draft instead. |
| 409 | `must_keep` | The company is needed to keep an account working (for example the account provider). No deletion request is offered. Explain; do not promise anything. |
| 409 | `kept` | The user chose "keep this". Offer to undo it (`DELETE /v1/companies/{id}/keep`) to continue. |
| 409 | `contact_unreviewed`, `contact_stale` | The contact has not been checked by a person, or the check is a year old. The draft can be read; approving and sending are refused. |
| 409 | `no_contact`, `contact_bounced`, `contact_changed` | No verified grievance contact (or it stopped working or changed). The request is blocked until it is checked or recreated. |
| 409 | `approval_required`, `already_sent`, `send_in_progress`, `invalid_transition`, `request_not_editable`, `request_not_closable`, `company_excluded`, `fictional_company`, `inbox_not_connected`, `inbox_limit`, `draft_integrity` | The request or company is not in a state where that is allowed. The `detail` says why. |
| 422 | `draft_unsafe` | The text looks like it holds an ID-like number, or still has an `[OPEN]` placeholder. `findings` names the kinds. Ask the person to edit it. |
| 422 | `idempotency_key_reuse` | That key was used for a different request. Make a new key. |
| 429 | `rate_limited`, `daily_cap_reached` | Slow down; or the daily limit for sent requests was reached. |
| 500 | `internal_error` | Something failed on our side. Nothing in the answer is about the person's data. Try again later, and give support the `requestId`. |
| 502 | `send_failed` | Gmail did not accept the message; nothing was sent. Retrying with the same key is safe. |
| 502 | `send_outcome_unknown` | Gmail did not confirm. The request is **not** marked sent and is **not** retried automatically. Tell the person to check the Sent folder in Gmail. |
| 503 | `real_send_blocked`, `send_disabled` | Sending is switched off here (real sending is off until it is enabled, the statute wording is verified and the follow-up wording is signed off, and only for accounts on the owner's allowlist). The draft can still be edited and approved. |
| 503 | `auth_not_configured`, `encryption_not_configured`, `not_ready` | The server is missing configuration. |

### New in stage 2: Download my data

| Call | Answers | What each error means for the screen |
| --- | --- | --- |
| `GET /v1/me/export` | 200 the file (`Content-Disposition: attachment`); 401 `unauthorized`; 429 `rate_limited` | `rate_limited`: the person asked for the file several times in a minute; ask them to wait a moment. It works while deletion is pending. |

The file holds the companies list and the request history as Erase.me holds them: names, dates, statuses, the approved text, follow-ups, reply counts and the person's own reported answers. It has no ids, tokens, hashes or reply content, and no copy stays on the server. Save it as it comes; do not show the raw JSON as a screen.

### New in Phase 2: reporting an outcome and marking a form request as submitted

| Call | Answers | What each error means for the screen |
| --- | --- | --- |
| `PUT /v1/requests/{id}/outcome` | 200 the request; 400 `validation_failed` (not one of the four outcomes, or an extra field); 404 `not_found`; 409 `invalid_transition` | `invalid_transition`: the request has not been sent yet (a draft or approved one), or it is closed or bounced, so there is no outcome to report. Do not offer the control; `canSetOutcome` says when it applies. |
| `POST /v1/requests/{id}/submitted` | 200 the request (also when it was already marked); 400 `validation_failed`; 404 `not_found`; 409 `not_a_form_request`, `draft_changed`, `must_keep`, `kept`, `company_excluded`, `no_contact`, `contact_bounced`, `contact_changed`, `draft_integrity`, `already_sent`, `invalid_transition`; 422 `draft_unsafe` | The guards of approve and send run again. `draft_changed`: show the latest draft and ask for the copy again; do not retry by itself. `draft_unsafe` with `open_placeholder`: the unresolved `[OPEN]` line is still in the draft. `canMarkSubmitted` says when the action applies. |

The outcome is what the person **reports**: `confirmed_erased`, `refused`, `needs_more_info`, `legal_reason_cited` ("Company cited a legal record-keeping reason", its own answer and never a refusal), or `no_answer_yet` to take a report back. Erase.me never infers it, not from a reply it found, who sent it or what it said. Always show it as **"Reported by you"**, never as a verified fact, and say nothing about what the company did or will do. `replies` on a request view is only counts and times found from message headers (`count` replies from a person, `automaticCount` automatic ones, which do not change the status); Erase.me does not read or keep what a reply says, so point the person to Gmail to read it.

`POST /v1/requests/{id}/submitted` sends nothing. The person pasted the draft into the company's web form and says so, naming the exact draft they copied (`draftHash`). The request then becomes `sent` with `channel: "web_form"`, which starts the clock for a reply. A web form has no Gmail thread, so there are no reply checks for it and the person reports the outcome.

### New in Phase 2: the follow-up

A request that has had no reply from a person by `FOLLOWUP_AFTER_DAYS` (30 by default) becomes `no_reply` at the next hourly sweep, whether or not a follow-up can be prepared, and is offered one polite follow-up, in the same Gmail conversation. The request view's `followup` says where it stands: `state` is `none`, `not_due`, `due`, `drafted`, `approved`, `sent` or `submitted`; `dueAt`; the `draft` to review; and `canCreate`, `canSend`, `canMarkSubmitted` and `blockers`.

| Call | What it does | Errors worth a screen of their own |
| --- | --- | --- |
| `POST /v1/requests/{id}/followup` | Prepares the draft (asking again returns it). A request still `sent` moves to `no_reply`. Nothing is sent. | 409 `followup_not_due`, `followup_limit_reached`; `invalid_transition` (a reply arrived, an outcome was reported, or the request was never sent); the first request's guards: `must_keep`, `kept`, `company_excluded`, `no_contact`, `contact_bounced`, `contact_changed` |
| `PATCH /v1/requests/{id}/followup/draft` | A new version. An approved follow-up goes back to `drafted`. | 409 `draft_changed` (reload, never retry by itself), `request_not_editable`, `send_in_progress`; 422 `draft_unsafe` |
| `POST /v1/requests/{id}/followup/approve` | Approves exactly the version shown (`draftHash`). | 409 `draft_changed`, `use_form` (a web-form follow-up is copy-only), `already_sent`; 422 `draft_unsafe` (including the unresolved `[OPEN]` line) |
| `POST /v1/requests/{id}/followup/send` | Sends it in the first message's thread. Needs an `Idempotency-Key`. | 409 `approval_required`, `already_sent`, `send_in_progress`; 422 `idempotency_key_reuse`; 502 `send_failed`, `send_outcome_unknown`; 503 `real_send_blocked`, `send_disabled` |
| `POST /v1/requests/{id}/followup/submitted` | Web-form requests only: the person pasted it into the form. Nothing is sent. | 409 `not_a_form_request`, `draft_changed`, `already_sent` |

An **automatic reply** (out of office and similar) does not stop the follow-up clock: it never changes the request's status. A reply from a person, or an outcome the person reported, ends the wait. Real follow-ups stay off, behind the same gates as the first message (`real_send_blocked` until the statute wording is verified), and also until the follow-up wording has been signed off. In development and test every send answers `delivery: "fake"`: nothing left the machine, and the screen must say so.

Each item of `GET /v1/requests` also carries `replies` (`count` from a person, `automaticCount`) and `followup` (`state` and `canCreate`, the same values as on the request view), so a list or an overview needs no call per request.

### New in Phase 2: deleting an account

| Call | What it does |
| --- | --- |
| `DELETE /v1/me` | Asks for deletion. Starts the undo period (`ACCOUNT_PURGE_AFTER_DAYS`, 7 by default). At once Google is asked to remove access for each inbox, and reply checks, follow-ups and sending stop for this person. The session stays, limited to the routes below. Asking again keeps the first end date. |
| `GET /v1/me/deletion` | Where it stands: `status` (`active`, `deleting`, `deleted`), `deleteAfter`, `canUndo`, `paused`, and `googleAccess`. |
| `POST /v1/me/deletion/undo` | Cancels it inside the undo period. Their data is still there. The inboxes were disconnected when deletion was asked for, so they connect them again. 409 `not_pending_deletion` or `undo_window_closed`. |
| `POST /v1/me/deletion/now` | Skips the wait and deletes the personal data now. Ends every session and clears the cookie. |

Show `googleAccess.message` when it is not null: Google did not confirm removing access for `googleAccess.notRevoked` inboxes (a count, never an address), and the person should remove Erase.me in their Google account settings.

After the undo period an hourly job deletes the personal data. A tombstone user row stays with no email, no name, no Google id and no hash of any of them. **The copies of sent requests in the person’s own Gmail are not touched**, and `gmailCopies` in every response says so. Detected companies are deleted `INBOX_RETENTION_DAYS` (30) after an inbox is disconnected, except those a request was made about, which stay with the inbox address removed. Closed requests are not deleted on a timer unless `REQUEST_RETENTION_DAYS` is set above 0.

### New in Phase 3: the admin API (`/v1/admin/...`)

For the staff console only, served to `ADMIN_WEB_ORIGIN` and never to the user web app. Staff sign in with Google and then a six-digit code from an authenticator app. Staff sessions use their own cookie (`erase_admin`, `__Host-erase_admin` over https) and their own CSRF token from `GET /v1/admin/me`; a user cookie is never accepted here and an admin cookie is never accepted elsewhere. A session lasts 8 hours from the code and is never extended. Every admin route refuses a caller outside `ADMIN_IP_ALLOWLIST`.

| Code | Status | What to do |
| --- | --- | --- |
| `ip_not_allowed` | 403 | The caller's address is not on the allowlist. Say so; there is nothing to retry. |
| `second_factor_required` | 403 | Signed in with Google but not yet with a code. Go to the code step. |
| `totp_invalid` | 422 | Wrong or already used code. Ask again; after 5 wrong codes the sign-in ends. |
| `totp_locked` | 401 | Five wrong codes. The cookie is cleared; start again with Google. |
| `totp_already_enrolled` | 409 | The authenticator is set up. Ask for the code instead. |
| `totp_not_enrolled` | 409 | No authenticator yet. Call `POST /v1/admin/auth/totp/enroll` first. |
| `admin_exists` | 409 | That address is already on the staff list. |
| `cannot_change_self` | 409 | Nobody changes their own role, status or authenticator. Ask another owner. |
| `admin_not_configured` | 503 | `ADMIN_WEB_ORIGIN` or Google sign-in is not set up on this server. |
| `export_too_large` | 422 | The audit log export would hold more than 50,000 entries. Choose fewer days or add a filter. |

Only an `owner` can read the audit log (`GET /v1/admin/audit`) and manage staff (`/v1/admin/admins`). Reading either is itself written to the audit log before the answer is sent.

An owner can also download the log as a CSV file (`GET /v1/admin/audit/export`): the entries for a range of UTC days, oldest first, with the same filters as the list. Without `from` and `to` it covers the 30 days up to today, and it covers at most 366 days. A value a spreadsheet would read as a formula starts with an apostrophe. The export is recorded as `admin.audit.exported`, with its range, before any entry is read.

### New in stage 11: the success measures

`GET /v1/admin/metrics?from=YYYY-MM-DD&to=YYYY-MM-DD` (owner only) returns the seven measures of PRD section 10 for a range of UTC days: 30 days up to today by default, at most 366. Counts only, never a person, company, address or text. Each share is between 0 and 1, or null when there is nothing to count yet. Looking is recorded as `admin.metrics.viewed`. On the server, `pnpm --filter @erase/api metrics [from] [to]` prints the same report as a table.

### New in stage 4: users, requests, overview, operations and contacts (admin)

| Call | Who | What it returns |
| --- | --- | --- |
| `GET /v1/admin/users?email=` | owner, operator, support | People whose sign-in or inbox address is exactly this one, masked (`n***@e***.com`). The searched address is not recorded; each person found is (`admin.users.looked_up`). |
| `GET /v1/admin/users/{id}` | owner, operator, support | Status, inboxes, and counts of companies and requests by status. Masked unless you hold a reveal (`masked`, `revealedUntil`). 404 `not_found`. |
| `POST /v1/admin/users/{id}/reveal` | owner | The same, unmasked for 10 minutes. Needs `reason` (10 to 500 characters), recorded with the reveal before the addresses come back. Other roles get 403 `forbidden`. |
| `GET /v1/admin/requests?status=&before=&limit=` | owner, operator | Requests newest first: company, channel, status, dates. No address, text or reply. Page with `nextBefore`. |
| `GET /v1/admin/overview` | owner, operator | People, requests by status and the needs-attention counts. |
| `GET /v1/admin/operations` | owner, operator | Scans, inboxes, the last run of each recorded job, and when the registry and contact queue were refreshed. |
| `GET /v1/admin/contacts/demand` | owner, operator | The most wanted companies with no verified contact. A domain held by fewer than 5 people is not named and its count is not shown (`fewerThanFive` says how many such domains there are). |
| `GET /v1/admin/contacts/found` | owner, operator | Contacts that discovery found on companies' own pages, with the page and passage. They wait for review and are never used for sending. |

Every one of these is recorded in the audit log before it answers, and none of them can send, approve or change a request.

### New in stage 4: the proof pack and the records flag

`GET /v1/requests/{id}/proof-pack` returns a PDF (`Content-Disposition: attachment`) for a request that has been sent or submitted: the exact approved text, follow-ups, reply counts and labels, the outcome the person reported, the timeline and the fingerprint of every draft version. 404 `not_found`; 409 `not_sent` before it was sent (do not offer the button then).

`mayKeepRecords` on a company and on a request's `company` means the company may have to keep some records by law. A request is still offered, and its draft carries a paragraph asking which records are kept and why. Until the owner signs that wording off, the paragraph is an `[OPEN]` line, so approve answers 422 `draft_unsafe` with `open_placeholder` for these companies.

### New in stage 10: the registry methodology

`GET /v1/registry/methodology` is public (no session) and cached for 5 minutes. It returns the methodology in effect today: its version, thresholds, the evidence rule, the public labels, exclusions, limitations and the history of versions. It holds no company or request data. The text needs legal review before the registry is public (ROADMAP 10.5).

`GET /v1/registry/leaderboard?sort=best|slowest|never` and `GET /v1/registry/companies/{slug}` are public and cached for 5 minutes too. They read only the stored counts (`registry_stats`), never a request.

- The leaderboard lists only companies with enough counted requests and people (the methodology's thresholds). `excluded` totals the web-form and bounced requests left out across the registry.
- A company record below the thresholds is `{ slug, name, enoughRequests: false }` with no number at all. Above them it carries `basedOn` (the sample size), `from` and `to`, `repliesInDays` and whole-percent `shares`; every answer share is reported by users.
- An unknown slug, or a fictional development company, answers 404 `not_found`.

Every other route answers `Cache-Control: no-store`; only the registry sets its own.

## Outcomes that are not errors

`POST /v1/requests/drafts` answers 200 with one outcome per company. Treat each as data:

| `outcome` | Meaning |
| --- | --- |
| `created` | An email request was made; `requestId` is set. |
| `existing` | The company already has an open email request; `requestId` is set. |
| `use_form` | A web-form company: a request holds a draft to copy, and `formUrl` says where to paste it. |
| `kept` | The user chose to keep this company, so no request is made. `message` explains. |
| `blocked` | See `reason`: `must_keep`, `no_contact`, `contact_bounced`, `company_excluded`, `not_found`. `message` explains, without any promise about deletion. |

`selfServeUrl` (the company's own account-deletion page) is returned when the catalog has one, so it can be shown before a request by email. It is never given for a must-keep company.

## Wording

Results are hints from header metadata, never statements of fact: `confidence` is `high` (likely holds data) or `low` (may hold), and `activity` is `looks_in_use` or `looks_unused`, a hint and never a decision. The API makes no promise about what a company does with a request.
