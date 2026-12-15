# Erase.me — Technical Requirements Document (TRD)

Version 1.8 · 2026-11-29 · Owner: Navodya
Read with `docs/product/PRD.md`. Feature IDs (F1…F15) refer to the PRD. All planned parts are in launch scope (ADR 0010). Decisions are in `docs/adr/`.
**[ASSUMPTION]** marks a proposal to confirm. **[OPEN]** marks an unresolved question. **(planned)** marks a design that is not built.

---

## 1. Goals and constraints

- Five surfaces with separate frontends: app, admin, support (help center), product, plus the marketing landing.
- One core backend API shared by app, admin and the help center's ticket features.
- AI is a separate service, called only by the core API.
- Backend and AI are hosted separately from the frontends.
- Solo build. Prefer boring, well-documented tools. Everything testable and reproducible locally with Docker.
- Privacy first: minimum data, no email bodies stored, strict access control and audit.

## 2. Architecture overview

```mermaid
flowchart LR
  subgraph Frontends [Frontends: Next.js, hosted on a frontend host]
    WEB[apps/web\napp.erase.me + erase.me]
    ADM[apps/admin\nadmin.erase.me]
    SUP[apps/support\nsupport.erase.me]
    PRD[apps/product\nproduct.erase.me static]
  end
  API[services/api\nCore API api.erase.me\nTypeScript]
  AI[services/ai\nAI service private\nPython FastAPI]
  PG[(Postgres\ncore data)]
  RD[(Redis\nqueues + cache)]
  VDB[(Postgres + pgvector\nAI corpus)]
  GM[Gmail API]
  LLM[LLM provider]
  WEB --> API
  ADM --> API
  SUP --> API
  API --> PG
  API --> RD
  API --> GM
  API --> AI
  AI --> VDB
  AI --> LLM
```

The diagram is the target. Today only `apps/web`, the core API, Postgres and Gmail are in use; Redis is not used by the code, and the AI service is a health check.

Rules:
1. Frontends call only the core API (through `@erase/api-client`). They never call the AI service or Gmail.
2. The core API owns the database, Gmail tokens, business rules, auth and audit.
3. The AI service is private (no public URL). It receives minimal inputs from the core API, returns structured outputs, keeps no personal data, and never reads the core database.
4. product.erase.me is static: no backend, no cookies shared with other surfaces.
5. Gmail tokens never leave the core API.

## 3. Repository (monorepo)

pnpm workspaces + Turborepo. Layout already scaffolded:

```
apps/{web,admin,support,product}
services/api        TypeScript core API
services/ai         Python AI service
packages/{contracts,ui,api-client,config}
infra/{docker,terraform}  scripts/  docs/  .github/
```

- Node 22 (see `.nvmrc`; Vitest 5 needs 22.12 or newer), pnpm 9, Python 3.12.
- One lockfile per ecosystem. Conventional Commits. Trunk-based with short branches and PRs. CODEOWNERS enforced.
- Each app and service has its own `package.json`/`pyproject.toml`, README, tests and env schema.

## 4. Technology choices

| Area | Choice | Why |
| --- | --- | --- |
| Frontends | Next.js (App Router), React, TypeScript strict | One framework for 4 apps, static + server rendering, shared components |
| Styling | Tailwind CSS with design tokens from `packages/ui`; Inter font | Matches design system, fast iteration |
| Components | Radix UI primitives + own components in `packages/ui` | Accessible by default |
| Data fetching | `@erase/api-client` (generated from OpenAPI) + TanStack Query | Typed, cached |
| Forms/validation | React Hook Form + Zod | Shared schemas |
| Core API | Node 22, TypeScript, **Fastify**, Zod, `zod-to-openapi` **[ASSUMPTION]** | Fast, typed, schema-first; the user confirmed TypeScript is acceptable via the scaffold |
| ORM/migrations | Drizzle ORM + SQL migrations **[ASSUMPTION]** (Prisma is an acceptable alternative) | Close to SQL, simple |
| Database | PostgreSQL 16 | Relational data, row-level controls |
| Queue/jobs | In-process queue and scheduler today; Redis + BullMQ **(planned)** when workers move out of the API | Scans, reply checks, follow-ups, purge (6.5) |
| AI service | Python 3.12, FastAPI, Pydantic v2 | Ecosystem for LLM, RAG, MCP |
| LLM | Provider-agnostic wrapper; default Anthropic Claude **[ASSUMPTION]** | Tool use, structured output |
| RAG store | Postgres + pgvector, separate database owned by the AI service | One less moving part |
| Embeddings | Provider embedding model behind an interface **[OPEN]** which model | Swappable |
| MCP | Python MCP SDK; a read-only Gmail MCP server in `services/ai/app/mcp`. No Calendar or Drive connector (ADR 0015) | Demonstrates MCP connectors |
| Auth (users) | Google OIDC sign-in; server sessions in secure cookies | Simple, safe |
| Auth (admin) | Google Workspace/SSO + TOTP 2FA + IP allowlist; separate session cookie | Stronger boundary |
| Observability | OpenTelemetry, structured JSON logs (no PII), Sentry | Standard |
| Testing | Vitest, Playwright, Supertest, pytest, Evals harness | Pyramid |
| CI/CD | GitHub Actions; preview deployments for frontends | Already scaffolded |
| Mobile | PWA only (no Flutter, no native apps) | One codebase, no app-store dependency |
| Hosting | Frontends: a Next.js host (for example Vercel). API + AI: a container host (for example Render, Railway or Fly.io). Managed Postgres and Redis next to the API | Separate hosting as required. Vendor choice **[OPEN]** |

## 5. Domains and environments

| Host | Serves | Notes |
| --- | --- | --- |
| erase.me | Landing | apps/web public routes |
| app.erase.me | User app | apps/web authenticated routes |
| admin.erase.me | Admin | Separate cookies (host-only), IP allowlist |
| support.erase.me | Help center | Static docs + signed-in ticket pages |
| product.erase.me | Product site | Static |
| api.erase.me | Core API | CORS allow-list of the four origins above |
| (private) ai.internal | AI service | Not publicly routable; service token or private network |

Environments: `local` (Docker Compose), `staging`, `production`. Separate Google OAuth clients, databases, secrets and LLM keys per environment.

## 6. Core API (services/api)

### 6.1 Module structure
`src/modules/<module>/{controller, service, repository, schema, tests}`. No business logic in controllers. Repositories are the only code that touches the DB.

Modules: `auth`, `gmail`, `companies`, `requests`, `tracker`, `money`, `kyc`, `aliases`, `registry`, `audit`, plus `tickets` (to add) and `admin` (sign-in, staff and audit log built, ADR 0022). Shared: `common` (errors, pagination, ids), `config` (validated env), `db`, `jobs`, `clients/ai`.

### 6.2 API conventions
- REST, JSON, versioned under `/v1`. OpenAPI 3.1 generated from Zod schemas into `services/api/openapi/openapi.json`; `packages/contracts` and `packages/api-client` are generated from it in CI (fail CI on drift).
- Auth via session cookie; CSRF token for state-changing requests; `SameSite=Lax`, `Secure`, `HttpOnly`, domain `.erase.me` for user session only (admin session is host-only on `admin.erase.me`).
- IDs: prefixed ULIDs (`usr_`, `req_`, `cmp_`, `tkt_`).
- Errors: RFC 9457 problem details with stable `code` values.
- Pagination: cursor-based. Idempotency keys on POSTs that send or create (`Idempotency-Key`).
- Rate limits per IP and per user; stricter on auth and send.
- Every admin read of personal data writes an audit entry before returning data.

### 6.3 Endpoints (v1)
The built routes are the ones in `services/api/openapi/openapi.json`; this list summarises them.

**Built**

Health: `GET /healthz`, `GET /readyz`

Auth, account and "Your data" (F1, F15)
- `GET /v1/auth/google/start`, `GET /v1/auth/google/callback` (one callback for both sign-in and connecting an inbox)
- `POST /v1/auth/logout`, `GET /v1/me`
- `DELETE /v1/me` (start deletion: undo period, revoke at Google), `GET /v1/me/deletion`, `POST /v1/me/deletion/undo`, `POST /v1/me/deletion/now`
- While deletion is pending, other routes answer 403 `deletion_pending`.

Inboxes and scans (F1, F2)
- `GET /v1/inboxes`, `POST /v1/inboxes/connect/start`, `DELETE /v1/inboxes/{id}` (disconnect)
- `POST /v1/inboxes/{id}/scan`, `GET /v1/inboxes/{id}/scan` (status and progress, polled)

Companies (F2)
- `GET /v1/companies`
- `PUT /v1/companies/{id}/keep`, `DELETE /v1/companies/{id}/keep`
- `PUT /v1/companies/{id}/not-mine`, `DELETE /v1/companies/{id}/not-mine`; `GET /v1/companies` lists marked companies apart, in
  `excluded`. Marking runs in one transaction under row locks: "keep" is cleared, drafts not sent are closed and unsent
  follow-ups cancelled; sent requests stay, replies are still checked and no follow-up is offered. Refused for a must-keep
  company and while a message is being sent or its result is unknown. Audit entries carry IDs only

Requests and tracker (F6, F7)
- `POST /v1/requests/drafts`, `GET /v1/requests`, `GET /v1/requests/{id}` (list items carry `followup {state, canCreate}` and `replies {count, automaticCount}`)
- `PATCH /v1/requests/{id}/draft`, `POST /v1/requests/{id}/approve`, `POST /v1/requests/{id}/send`, `POST /v1/requests/{id}/close`
- `PUT /v1/inboxes/{id}/auto-resync`, `POST /v1/inboxes/{id}/auto-resync-notice`, `GET /v1/scan-limits` (ADR 0019)
- `POST /v1/requests/{id}/submitted` (web form sent by the person)
- `POST /v1/requests/{id}/possible-reply` (web form: the person says whether a message from the company's domain is a reply; ADR 0018)
- `PUT /v1/requests/{id}/outcome` (the person's report, including `legal_reason_cited`: "Company cited a legal record-keeping reason", ADR 0011)
- `POST /v1/requests/{id}/followup`, `PATCH /v1/requests/{id}/followup/draft`, `POST /v1/requests/{id}/followup/approve`, `POST /v1/requests/{id}/followup/send`, `POST /v1/requests/{id}/followup/submitted`
- `GET /v1/requests/{id}/proof-pack` (built, 7.1): a PDF of the request, the approved draft's hash, the timeline, replies and the outcome; no email bodies. `409 not_sent` before the request is sent

**Planned**
- Companies: `GET /v1/companies/{id}`, `PATCH /v1/companies/{id}` (merge, category)
- Data download (F15): `GET /v1/me/export`
- Contacts (ADR 0013): `POST /v1/companies/{id}/contact-suggestions` (user-added), `POST /v1/companies/{id}/contact-reports`; company items carry the contact status
- Reply reading consent (ADR 0012): `PUT /v1/me/reply-reading`, `DELETE /v1/me/reply-reading`
- Exposure and Aadhaar map (F5): `GET /v1/exposure/summary`, `GET /v1/exposure/companies`, `PUT /v1/exposure/companies/{id}/status` (you-said, confirmed, company-confirmed; "likely" is computed). No field accepts a document number
- Money (F4): `GET /v1/money/summary`, `GET /v1/money/subscriptions`
- Overview (F3): `GET /v1/overview` (today the web app composes it from the lists)
- Registry (F9): `GET /v1/registry/leaderboard?sort=best|slowest|never` (built, 10.2: public, cached 5 minutes, only companies that meet the thresholds), `GET /v1/registry/companies/{slug}` (built, 10.2: below the thresholds it says so and carries no number), `GET /v1/registry/methodology` (built, 10.1: public, cached 5 minutes, version 1), `POST /v1/registry/corrections`, `POST /v1/registry/companies/{slug}/claim`
- Support (F12): `POST /v1/tickets`, `GET /v1/tickets`, `GET /v1/tickets/{id}`, `POST /v1/tickets/{id}/messages` ("Report a problem" creates a ticket)
- Admin (F11), under `/v1/admin`, separate auth:
  - Built (ADR 0022): `GET auth/google/start`, `GET auth/google/callback`, `POST auth/totp/enroll`, `POST auth/totp/verify`, `POST auth/logout`, `GET me`, `GET audit`, `GET|POST admins`, `PATCH admins/{id}` (staff and roles; replaces `GET|PUT roles`)
  - Built (3.2): `GET users?email=` (exact email, any role; audits each person found, never the email searched), `GET users/{id}` (masked unless this admin has an active reveal), `POST users/{id}/reveal` (owner only; `reason` of 10 to 500 characters, audited before anything is read; lasts 10 minutes, for that admin only)
  - Built (3.5, owner and operator): `GET overview` (people, requests by status, what needs attention), `GET operations` (scans, inboxes, the last run of each task, registry refresh, contact discovery), `GET requests` (newest first, by status, paged with `before`; company name, status, dates, follow-ups sent; no contact or email content). No route sends a request or a follow-up
  - Built (3A.1, 3A.2, owner and operator): `GET contacts/demand` (domains held by 5 or more people with their counts; the rest only as a count of domains), `GET contacts/found` (discovery's `auto_found` finds with source URL and passage, for review)
  - `GET performance`, `GET health`
  - `PATCH requests/{id}/label`
  - `GET tickets`, `GET tickets/{id}`, `POST tickets/{id}/reply`, `PATCH tickets/{id}`
  - `GET|POST companies`, `PATCH companies/{id}` (directory CMS)
  - `GET contacts/review`, `POST contacts/review/{id}/approve|edit|reject`, `GET contacts/coverage`
  - `GET|POST content`, `PATCH content/{id}`, `POST content/{id}/publish` (templates and legal wording, ADR 0008)
  - `GET|PUT roles`
  - `GET registry/corrections`, `PATCH registry/corrections/{id}`, `PATCH registry/statements/{id}`
  - `GET audit`, `GET audit/export` (owner only; CSV, oldest first, UTC days, 30 days by default and at most 366, at most 50,000 entries; the export is itself audited as `admin.audit.exported` with its range before any entry is read)
  - `GET metrics` (owner only): the PRD section 10 measures for a range of UTC days, counts only, audited as `admin.metrics.viewed`. The same report prints with `pnpm --filter @erase/api metrics [from] [to]`, audited as `metrics.reported`

### 6.4 Data model (PostgreSQL)

Naming: snake_case, `created_at`/`updated_at`, soft delete only where stated. The migrations in `services/api` are authoritative.

**Built**
```
users(id, google_sub, email, name, status[active|suspended|deleting], created_at, updated_at,
      deletion_requested_at, deletion_due_at, token_revoke_failed, deleted_at)   -- after purge: tombstone, no personal data
sessions(id, user_id, token_hash, created_at, last_seen_at, expires_at, revoked_at)
oauth_states(id, state_hash, purpose[signin|connect], user_id, code_verifier, nonce, created_at,
             expires_at, consumed_at)
inboxes(id, user_id, email, provider, status[connected|disconnected|error], token_ciphertext,
        token_key_id, scopes, connected_at, disconnected_at, last_scan_at, purge_after, created_at, updated_at)
scans(id, inbox_id, status[queued|running|done|failed], progress_pct, found_count, started_at,
      finished_at, cursor, error_code, created_at)
companies(id, slug, name, domains[], category, grievance_channel[email|web_form], grievance_email,
          grievance_form_url, grievance_source, grievance_verified_on,
          grievance_status[unknown|verified|bounced], is_fictional, cancel_url, self_serve_url,
          must_keep, may_keep_records, created_at, updated_at)
                                       -- must_keep means "Needed for your account"; may_keep_records is
                                       -- "May have to keep records" (ADR 0007, 2.2); never both
user_companies(id, user_id, company_id, inbox_id, first_seen, last_seen, last_transactional_at,
               signal_types[], risk_level, holds_hint[], status[active|not_mine|requested], kept_at,
               created_at, updated_at)
requests(id, user_id, user_company_id, channel[email|web_form], status, thread_id, sent_at, due_at,
         day30_followup_at, sent_message_id, sent_rfc_message_id, reply_checked_at,
         reply_check_failures, first_reply_at, created_at, updated_at)
request_drafts(id, request_id, followup_id, version, to_email, subject, body, draft_hash,
               created_by[template|ai|user], created_at)
request_followups(id, request_id, sequence, status[drafted|approved|sent|submitted|cancelled],
                  approved_hash, sent_at, gmail_message_id, created_at, updated_at)
request_events(id, request_id, type[drafted|edited|approved|sent|submitted|bounced|reply_received|
               reply_label|outcome_set|followup_drafted|followup_approved|followup_sent|closed],
               actor_type[user|system|admin], actor_id, draft_hash, payload, created_at)   -- append-only
request_replies(id, request_id, gmail_message_id, received_at, sender_domain,
                sender_match[company|other|unknown], automatic, created_at)   -- metadata only, never text,
                                                                              -- subject or address
reply_labels(id, request_id, label[deleted|info_requested|refused|other], confidence, signals,
             source[model|admin], confirmed_by, created_at)                   -- table exists, unused until Phase 3
idempotency_keys(id, user_id, scope, key, request_id, followup_id, status, response_status, response,
                 created_at, completed_at)
job_runs(id, task, dry_run, started_at, counts, created_at)                   -- counts only
audit_log(id, at, actor_type, actor_id, role, action, target_type, target_id, reason, ip, request_id)
                                                                              -- append-only
contact_demand(domain, holder_count, refreshed_at, discovery_checked_at)    -- counts only, no user reference
company_contacts(id, company_id, channel[email|web_form], value, source_url, snippet, status, found_by,
                 found_at, verified_on, created_at, updated_at)  -- ADR 0013; discovery writes auto_found only,
                                                                 -- never used for sending
admin_reveals(id, admin_id, user_id, reason, created_at, expires_at)        -- 3.2; 10 minutes, one admin
```

Request status: `drafted | approved | sent | reply_received | replied_deleted | replied_info_requested | replied_refused | replied_legal_reason | no_reply | closed | bounced`. The `replied_*` values record the **person's** report.

**Planned**
```
company_contacts: recheck_due_on, reviewed_by; statuses user_added and stale  -- with the directory review (3A.3)
contact_submissions(id, user_id, company_id, kind[suggestion|report], contact_id, detail, status, created_at)
request status replied_cited_retention         -- user-reported outcome [ASSUMPTION: name]
reply_reading_consents(user_id, granted_at, withdrawn_at)            -- ADR 0012
exposure_status(user_company_id, document[aadhaar], status[you_said|confirmed|company_confirmed],
                set_by=user, set_at)           -- ADR 0006: "likely" is computed from headers; no numbers, no images
content_items(id, kind[request_template|followup_template|legal_wording], version, body,
              verified, published_by, published_at)                           -- ADR 0008
subscriptions(id, user_company_id, billing_period, amount_minor, currency, next_renewal, looks_unused, evidence)
aliases(...), alias_messages(...)                                             -- F8
tickets(id, user_id, topic, subject, status[open|waiting_user|solved], assignee_id, request_id NULL, created_at, solved_at)
ticket_messages(id, ticket_id, author_type[user|admin], author_id, body, created_at)
admin_users(id, email, role, totp_secret_ciphertext, active)
registry_stats(company_id, methodology_version, window_start, window_end, counted_requests, distinct_users,   -- built, 10.2
               in_progress, excluded_web_form, excluded_bounced, excluded_test_send, no_reply, replied_no_answer,
               reported_erased, reported_refused, reported_info_requested, reported_legal_reason,
               median_reply_days, refreshed_at)                               -- one row per company and version; counts only
company_statements(id, company_id, body, verified_email_domain, status[pending|published|removed], created_at, published_at)
registry_corrections(id, company_id, reported_by_type, detail, status[open|accepted|rejected], resolution, created_at, resolved_at)
-- registry_methodology is not a table: its versions live in code (modules/registry/methodology.ts), so a change is reviewed like code
feature_flags(key, value)
```

Constraints and rules
- `request_events` and `audit_log` are append-only. The application role (`erase_app`) has no DELETE on any table; deletion happens only through the `SECURITY DEFINER` purge functions (6.5, 8.4).
- A `requests.status` transition is validated in the service layer against the state machine (PRD F7) and recorded as an event.
- (planned) Only a `verified` contact with a source URL and a verified date can be approved or sent to (ADR 0013); changing it voids the approval, as today.
- Sending requires an approval whose draft hash equals the current draft's, for requests and follow-ups. Database triggers refuse an unapproved send as well as the service.
- Registry views read `registry_stats` only (built, 10.2). Public output requires the methodology's minimum requests and distinct users, rounded percentages, sample size and date range. Words like compliant/non-compliant/violating/illegal are forbidden in API fields and enums. A reported answer counts only if `request_replies` has a reply with `sender_match = 'company'` and `automatic = false` for that request (ADR 0011); "cited a legal record-keeping reason" is shown only for a company with 10 or more requests in total; web-form requests are not counted; outputs say "reported by users" and never "honored".
- `refresh-registry` recomputes from events so corrections flow through, recording the methodology version (built, 10.2). A company whose requests have all left the window is set back to zero. Fictional development companies are never published.
- Indexes: `(user_id)` on user-owned tables; `(status, due_at)` on `requests`; `(company_id)`; GIN on `companies.domains`.
- Ownership is enforced in services and repositories. Row-level security **[ASSUMPTION, not built]** would add defence in depth.

### 6.5 Background jobs
Jobs run **inside the API process**. Scans use an in-process queue behind a `JobQueue` interface and resume from a stored cursor. Timed tasks use a scheduler with one Postgres advisory lock per task, so a task never runs twice at once. Redis and BullMQ replace both when workers move out of the API **(planned)**.

| Task | Trigger | Notes |
| --- | --- | --- |
| Scan | User connects or rescans | Pages through Gmail, extracts header signals, resumable cursor, idempotent upserts |
| `auto-resync` | Every 15 minutes, advisory-locked | Starts a scan for each connected inbox whose chosen interval (6, 12 or 24 hours) has passed; skips one with a scan running or in back-off (15 minutes doubling to 6 hours); never due when disconnected, revoked or the account is being deleted (ADR 0019) |
| Send | User sends | In the request itself, with an idempotency key; stores the thread id. Not a background job |
| `poll-replies` | Every 15 minutes (`REPLY_POLL_MINUTES`) for requests that are sent, not answered and younger than `REPLY_POLL_MAX_AGE_DAYS` (120) | `threads.get`, headers only (no snippet, no body); a reply is recorded as metadata (message id, time, sender domain, whether automatic). No classifier: the user sets the outcome |
| `followup-sweep` | Hourly | Sets `no_reply` on every sent request past `FOLLOWUP_AFTER_DAYS` (30) with no reply, whether or not a follow-up is possible; prepares at most `FOLLOWUP_MAX` (1) follow-up draft where allowed. Never approves or sends |
| `purge` | Hourly | Calls the `SECURITY DEFINER` functions (`purge_sessions`, `purge_inboxes`, `purge_users`, `purge_user`, `purge_requests`): ended sessions and sign-in attempts; inboxes disconnected longer than `INBOX_RETENTION_DAYS` (30); accounts past `ACCOUNT_PURGE_AFTER_DAYS` (7), leaving a tombstone with no personal data; closed requests only if `REQUEST_RETENTION_DAYS` is above 0 (off by default). Fixed SQL, pinned `search_path`, batch limit, dry run, counts only in `job_runs`. Copies of sent requests in the person's Gmail are never touched |
| `bounce-detect` | Inside `poll-replies` | A message on the thread that answers ours and whose `X-Failed-Recipients` names the contact moves a `sent` or `no_reply` request to `bounced` and flags the contact `bounced` if it is still that address. Headers only (adds `Content-Type` and `X-Failed-Recipients`). Delivery reports and mail-server notices are automatic mail, never a reply (ADR 0021) |
| `enrich-company` **(planned)** | New company found | Canonical company, category, contact (AI and directory) |
| `notify` **(planned)** | Events | Email to the user, no personal content |
| `contact-demand` | Daily | Count directory-lacking domains across users into `contact_demand`, skipping personal-looking domains (mailbox providers and the scan exclude list); no user reference kept. In the demand and coverage views, counts under 5 show as "fewer than 5" with the domain hidden; the contact review queue shows such a domain with no count and no user |
| `contact-discovery` | Hourly, only when `CONTACT_DISCOVERY_ENABLED=true` (off by default) | Up to 10 queued domains a run, each looked at again after 30 days, one request a second. Reads the domain's robots.txt (a 4xx allows all, anything else blocks all), then fixed paths in order (`/privacy`, `/privacy-policy`, `/privacy-notice`, `/grievance`, `/grievance-redressal`, `/legal/privacy`, `/data-protection`) until one gives a find. Extracts addresses and forms near grievance or privacy wording by rules and stores them `auto_found` with source URL and passage for review (8.5). Safe fetching: HTTPS only, public addresses only, size and time limits |
| `contact-recheck` **(planned)** | Daily | Mark a contact due for a check at `CONTACT_CHECK_DUE_DAYS` (180) and `stale` at `CONTACT_STALE_DAYS` (365) after its verified date; `stale` blocks approval and sending |
| `gmail-push` **(planned, roadmap 12.6)** | Gmail Pub/Sub notification | Trigger a header-only reply check for the thread; polling stays as the fallback |
| `refresh-registry` | Hourly | Recompute `registry_stats` from request events and replies under the methodology in effect, for requests first sent in the last 12 months. Ids, times and codes only are read, and only counts are stored |

A user whose account is pending deletion is skipped by every task except `purge`. Tasks are idempotent; a failed run is logged by error type and tried again at the next interval. Retries with backoff, a dead-letter queue and job metrics come with BullMQ **(planned)**.

### 6.6 Gmail integration
- Client: a small typed `fetch` client behind interfaces (so tests use a fake Gmail). Tokens encrypted at rest (section 8).
- Scan strategy: list messages in batches using targeted queries (for example `category:updates OR subject:(welcome OR receipt OR invoice OR "verify your")`, plus `list:` header signals), then fetch **metadata only** (`format=metadata`, headers From, Subject, Date, List-Unsubscribe, List-Id). Bodies are not fetched in scan.
- Respect per-user and per-project quotas; exponential backoff on 429/5xx; cap concurrent requests.
- Sending: Gmail `messages.send`; the returned thread id is stored and used to find replies. **No Gmail label** is applied (it needs a label or modify scope). A follow-up goes into the same thread.
- Real sends are gated (7.5); otherwise the sender is a labelled fake and nothing leaves the machine.
- Reply polling: `threads.get` with `format=metadata`, a fixed list of `metadataHeaders` and a partial-response `fields` filter, for stored thread ids. **Message text is never fetched today.** It needs no scope beyond `gmail.readonly` (Google lists `gmail.readonly` among the scopes for `users.threads.get`). **(planned, ADR 0012)** One exception, for the classifier: only with the user's separate opt-in, only for replies on requests that user sent, fetched by the core API, passed to the AI service in memory, never stored or logged. It needs a privacy review before it ships.
- Scopes **[ASSUMPTION]**: `openid email profile` for sign-in; `https://www.googleapis.com/auth/gmail.readonly` and `https://www.googleapis.com/auth/gmail.send` for inboxes. The Gmail read scope is a *restricted* scope: public production use needs Google OAuth verification and an annual third-party security assessment. In test mode, up to 100 named test users. Confirm current requirements in Google's documentation before launch.

## 7. AI service (services/ai)

### 7.1 Responsibilities
1. **Extraction**: turn email metadata signals into a canonical company, category and a "likely holds" hint set.
2. **RAG**: retrieve grounded legal context for drafts (DPDP Act text and rules, summaries) and company-specific context (grievance policies where known).
3. **Agent loop**: plan and execute multi-step tasks with tools: draft a request, find a grievance contact, classify a reply, propose a follow-up.
4. **MCP connectors**: expose Gmail (read metadata and thread headers; read-only, with no send tool) as an MCP server consumed by the agent, with the core API as the auth broker. Calendar and Drive connectors are **not in launch scope** (ADR 0015): every extra Google permission makes verification harder, and Gmail is enough to show MCP.
5. **Evals**: automated evaluation of extraction, drafting and classification quality.

### 7.2 Service interface (called by core API only)
Auth: shared service token (rotating) over a private network; reject anything else.

```
POST /v1/extract/companies      in: [{sender_domain, display_name, subject_hash, headers_signals}]
                                out: [{company_slug|null, name, category, confidence, signals[]}]
POST /v1/draft/erasure          in: {user:{name, email}, company:{name, grievance_email, category,
                                     may_keep_records}, holds_hint[], locale}
                                out: {to, subject, body, citations[{source, section}], model, prompt_version}
POST /v1/classify/reply         in: {reply_text, request_context:{company, sent_at}}   (only with the opt-in of 6.6; text in memory only)
                                out: {label, confidence, signals[]}
POST /v1/contact/find           in: {company_name, domains[]}
                                out: {email|null, source_url|null, confidence}
POST /v1/followup/draft         in: {previous_draft, days_elapsed, reply_label|null}
                                out: {to, subject, body}
GET  /healthz
```

All outputs are validated with Pydantic and returned as structured JSON. Reject and retry once on schema failure; then return a typed error.

### 7.3 RAG design
- **Corpus** (`services/ai/data/corpus`): the DPDP Act 2023 text (Sections 8, 12, 13 at minimum), applicable rules once notified, official guidance, and Erase.me-authored plain-language notes. Each document has `source_url`, `retrieved_at`, `version`.
- **Pipeline**: ingest → chunk by section/heading (≈300–500 tokens, overlap 50) → embed → store in pgvector with metadata → hybrid search (vector + keyword) → rerank → top-k (k=4) with citations.
- **Grounding rule**: any legal claim in a draft must cite a retrieved chunk; if no supporting chunk, omit the claim. Drafts never invent section numbers.
- **Refresh**: `scripts/ingest_corpus.py` is run on demand and in CI to verify the corpus builds; changes to the corpus require a PR.
- **Boundary**: the vector database is owned by the AI service; it holds no user data.

**Contact discovery (planned, ADR 0013).** Before the AI service exists, discovery is rule-based in the core API **[ASSUMPTION]**: it retrieves pages from the company's own domain and keeps the URL and passage as the citation. Stage 9 builds on this: the same cited pages become a retrieval source for `contact/find` and for company-specific context. A model never supplies an address that is not in a retrieved passage. This corpus of public company pages holds no user data.

### 7.4 Agent loop
Pattern: single orchestrator, bounded loop (max 6 tool calls), explicit tool schemas, deterministic post-validation.

```
state = {task, context}
repeat up to N:
  action = model.plan(state, tools)
  if action is final -> validate -> return
  result = run_tool(action)    # tools: retrieve_legal_context, lookup_company, find_contact,
                               # build_draft, check_must_keep, classify_text
  state += result
```

Guardrails: no tool can send email or change state (the AI service has no write access; sending is a core API action after user approval); tool inputs and outputs are logged without personal content; prompts are versioned in `services/ai/app/prompts`; timeouts and cost caps per request.

### 7.5 Draft, wording and send rules
These bind the current fixed template (`services/api`, no AI) and any later AI drafting.
- A draft is a **polite request, not a demand**: it asks for erasure and optionally a short summary of the data held, hopes for a written reply within 30 days (never a deadline), and says it is also made under any erasure process in the company's privacy policy. It uses "likely" or "may hold", names the user and inbox email, never includes ID numbers, never threatens, never claims a legal outcome.
- **Statute gate:** section numbers and the commencement date live in one paragraph behind `STATUTE_CITATION.verified`. The owner signed the paragraph off on 2026-12-06 (roadmap 1.10, P0.3), so it is `true` and drafts carry that paragraph. If the flag is set back to false, the draft carries an `[OPEN]` line instead, and approval and sending refuse any `[OPEN]` text. The start dates of the Act and the Rules are recorded in PRD section 13. The paragraph was not checked against the official Act text by the assistant (ADR 0020).
- **Follow-up gate:** follow-up wording has its own sign-off, `FOLLOWUP_WORDING.signedOff` (true since 2026-12-06). Real sending also needs the owner-only allowlist (ADR 0020).
- **Real-send gates:** `ALLOW_REAL_SEND` (off by default, refused in tests), the sending account's email on `REAL_SEND_ALLOWLIST` (empty by default; read only from the environment), a daily cap (`REAL_SEND_DAILY_CAP`, 5), a company that is not fictional and has a verified email contact (never `auto_found`, never past 365 days), the exact draft hash approved, and the two wording gates. Any other case is a labelled test send in development and test, and is refused elsewhere (ADR 0020).
- A company "Needed for your account" (`must_keep`) is never drafted, approved or sent. **(planned)** A company that "May have to keep records" gets a line acknowledging that it may be required to retain some records and asking which, why and for how long.
- **(planned)** Templates and legal wording come from the content CMS (ADR 0008); a draft records the version it used.
- Reply text reaches the classifier only under 6.6's opt-in. Classification labels (planned): `deleted`, `info_requested`, `refused`, `other`, with `signals`.

### 7.6 Evals (run in CI)
- Datasets in `services/ai/tests/evals/`: ≥ 50 labelled sender samples (extraction), ≥ 30 synthetic and consented real replies (classification), ≥ 20 draft prompts with rubric checks.
- Metrics: extraction precision/recall; classification accuracy and macro-F1; draft rubric pass rate (cites only retrieved and verified sections, includes name/email, no ID numbers, no threats, no deadline demand, hedged holdings).
- Gate **[ASSUMPTION]**: fail CI if classification macro-F1 < 0.85 or draft rubric pass rate < 95% on the golden set.
- Store eval reports as CI artifacts.

### 7.7 Privacy in the AI service
- No persistence of request payloads. Logs contain request ids, timings and token counts only.
- Use the provider's zero-retention options where available **[OPEN]**.
- Redact obvious personal data (phone numbers, long digit strings) from any text before sending to the LLM unless required for classification.

## 8. Security

### 8.1 Authentication and sessions
- Users: Google OIDC; server-side sessions stored in Postgres; rotating session ids; 30-day sliding expiry; revoke on logout/disconnect.
- Admin: SSO + TOTP; sessions 8 hours; IP allowlist at the edge and in the API; separate cookie name and host-only scope.
- All cookies `HttpOnly`, `Secure`, `SameSite=Lax`; CSRF token on mutations; strict CORS allow-list.

### 8.2 Authorisation
- Role-based for admin: `owner` (all), `operator` (requests, companies, users masked), `support` (tickets and masked user lookup).
- Ownership checks on every user resource (`user_id` from session, never from request body).
- Reveal of personal data: `POST /admin/users/{id}/reveal` with mandatory `reason`; returns data valid for 10 minutes; writes audit.

### 8.3 Data protection
- TLS everywhere; HSTS.
- Gmail refresh tokens: envelope encryption (AES-256-GCM, data key wrapped by a KMS-managed key); key id stored with the ciphertext; rotation supported.
- Secrets in the host's secret manager; never in the repo; `.env.example` only.
- Database: encrypted at rest (managed), backups encrypted, point-in-time recovery, restore drills.
- Logs: structured, request-id correlated, **no personal data**; a log scrubber is applied.
- Input validation with Zod/Pydantic at every boundary; output encoding in frontends; Content-Security-Policy; dependency scanning (Dependabot/`pnpm audit`/`pip-audit`); secret scanning in CI.
- Rate limiting and bot protection on auth, scan start, send and ticket creation.

### 8.4 Privacy by design
- Data minimisation: store only fields listed in PRD section 8. No message bodies, reply text or Aadhaar numbers are stored. Reply text is fetched only under the opt-in of 6.6 (ADR 0012); consent and withdrawal are recorded.
- Purpose limitation: data is used only for the user's own audit and requests, and for anonymised registry counts if those are built.
- Account deletion (PRD F15): `DELETE /v1/me` marks the account and revokes each inbox at Google (a failure is recorded as a count and shown to the person). For `ACCOUNT_PURGE_AFTER_DAYS` (7) the session is limited to the deletion routes, nothing is polled, drafted or sent, and undo is possible. `POST /v1/me/deletion/now` or the hourly `purge` task then removes all personal data through the `SECURITY DEFINER` functions, leaving a tombstone row.
- Data download: `GET /v1/me/export` builds the signed-in user's companies list and request history on demand, from their own rows only, as one JSON file (`format: "erase-me-data"`, `version: 1`); no ids, tokens, secrets, hashes, Gmail or thread ids, and from replies only counts and the first time; not stored; audited as `account.data_exported` without content; limited per person (5 a minute); it works while deletion is pending.
- Aadhaar map (ADR 0006): statuses and sources only. An opt-in body scan is not in scope; it would be local-only and needs its own privacy review.
- Breach process and contact documented in `docs/security/`; Erase.me needs its own privacy policy, terms and grievance contact before any external user.

### 8.5 Threat model highlights (STRIDE, to expand in `docs/security/threat-model.md`)
- Token theft → encryption, scoped tokens, revocation, anomaly alerts.
- Admin abuse → least privilege, masking, reasoned reveal, immutable audit, alerts on bulk reveals.
- Malicious reply content (prompt injection in an email) → classifier prompt treats text as data, structured output only, no tools with side effects, human review for low confidence.
- Spoofed replies → match thread id and sender domain to the company; flag mismatches.
- Contact discovery fetches addresses derived from user data (every queued domain; personal-looking domains skipped) → HTTPS only; public IP addresses only (checked after DNS and after each redirect); redirects stay on the company's domain; size, time and rate limits; no cookies or credentials sent; robots rules respected; page text is data, never instructions; nothing is fetched from mailbox or delivery domains or the scan exclude list.
- Planted contacts (a user or a page offers an attacker's address) → never sendable before review; the reviewer sees the source on the company's own domain; every decision is logged.
- Abuse of the registry → counts only from approved, sent requests; rate limiting; anomalies reviewed.

## 9. Frontend architecture

Shared
- `packages/ui`: design tokens (CSS variables), primitives (Button, Chip, Card, Table, Tabs, Input, Dialog, Toast), layout (AppShell, Sidebar, TopBar, PublicShell), charts (bar, progress). Storybook for components **[ASSUMPTION]**.
- `packages/api-client`: generated client and error handling.
- `packages/config`: ESLint, Prettier, tsconfig base.

Per app
- App Router; server components for static/SEO pages; client components for interactive parts; route groups `(public)` and `(app)`.
- State: server state via TanStack Query; local UI state with React state; no global store unless needed.
- Accessibility: WCAG 2.2 AA; keyboard navigation; visible focus; status never conveyed by colour alone (every chip has text); `prefers-reduced-motion` honoured.
- Performance: image optimisation, font subsetting (Inter), route-level code splitting, LCP < 2.5 s on mid-range mobile **[target]**.
- Error and empty states for every screen; skeleton loaders for lists; optimistic updates only for safe actions.
- i18n-ready strings (English first) **[ASSUMPTION]**.
- Analytics: privacy-friendly, first-party, no third-party trackers on app/admin/support; product site has none.

### 9.1 PWA (F14)

- **Scope:** `apps/web` (app.erase.me). `apps/support` becomes installable too **(planned, roadmap 4.6)** with the same caching rules; admin and the portfolio site are not.
- **Manifest:** `app/manifest.ts` (Next.js metadata route) with name, short name, `display: standalone`, `theme_color #2F55F4`, `background_color #F5F6F8`, `start_url /`, `scope /`, icons 192/512 and a maskable 512. Apple touch icon and `apple-mobile-web-app-capable` meta for iPhone.
- **Service worker:** a minimal hand-written worker (`apps/web/public/sw.js`).
  - Precache: the static shell, fonts, icons and an `/offline` page only.
  - Runtime strategy: network-only for `/v1/*` and any authenticated route. No caching of API responses, HTML of authenticated pages, or anything containing personal data.
  - Versioned cache names; old caches deleted on activate; `skipWaiting` only with a visible "Update available" prompt.
  - On logout: clear caches and the IndexedDB/localStorage keys the app created, **keeping only the public offline page and its files**, so the offline screen still works after sign-out.
- **Web push** **(planned)**: VAPID keys per environment; subscription stored in `push_subscriptions(id, user_id, endpoint, keys_ciphertext, created_at, last_used_at)`; payloads are generic (no personal content); a `notify` job sends push after email; unsubscribe on logout and on 404/410 responses. Opt-in prompt only after the first sent request.
- **iPhone:** in-app install hint (Share → Add to Home Screen) shown once and re-shown at most every 30 days; push requires the installed app.
- **Auth in standalone mode:** use the standard redirect flow; detect standalone (`display-mode: standalone`) and, if the OAuth redirect cannot complete in-app, open the system browser and return via a deep link or a polling "waiting for sign-in" screen. Test on real devices.
- **Headers:** `Service-Worker-Allowed`, correct `Content-Type` for the manifest, CSP that allows the worker script from the same origin.
- **Testing:** Lighthouse PWA audit in CI; Playwright offline test (no personal data shown offline); a logout test that asserts Cache Storage, IndexedDB and localStorage hold no personal data; a manual device checklist for Android Chrome and iPhone Safari before each release.

Landing page animation requirements (F10)
- Scroll-driven animations with CSS `animation-timeline: view()` under `@supports`, content visible by default.
- Sticky stacked cards with `position: sticky` and per-card `top` offsets; collapses to a normal list under 760px.
- Count-up numbers via CSS `@property`; reduced-motion disables all.

Content: two kinds (ADR 0008)
- **Managed content, in a CMS (planned):** request and follow-up templates, legal wording, and the company directory. Edited in admin, versioned, served by the core API. Legal wording keeps its verification gate; publishing it is owner-only and audited. A draft records the version it was made from, and an approved draft never changes. Until then: constants in the API and `catalog.json` plus the untracked local catalog.
- **Static content, in git (planned apps):** help centre (`apps/support/content/*`) and public product website (`apps/product/content/*`) pages are Markdown/MDX with front matter (`title`, `date`, `type`, `status`). Search via a static index (for example Pagefind) **[ASSUMPTION]**. No CMS for these.

Admin and support (planned): `apps/admin` holds performance, requests, operations, support inbox, directory and content CMS, users, roles and the audit log (PRD F11); every view of user data writes an audit entry before data is returned. `apps/support` holds the help centre and the signed-in "Report a problem" and "My tickets" pages (F12).

## 10. Observability and operations

- Logging: JSON, levels, request id, user id hash (never raw email).
- Metrics: request rate/latency/errors, job success/failure/latency, Gmail API errors and quota, AI latency/cost/tokens, classification confidence distribution, queue depth.
- Tracing: OpenTelemetry across frontend → API → AI.
- Alerts: API error rate, job failures, queue depth, Gmail quota > 80%, AI error rate, unusual admin reveal volume.
- Runbooks in `docs/runbooks/`: Gmail token revoked, queue stuck, bounce spike, AI provider outage, data deletion request.
- SLO targets **[ASSUMPTION]**: API availability 99.5%; p95 API latency < 500 ms (excluding scans); first scan results visible within 60 s of connecting.

## 11. Testing strategy

| Level | Tooling | Scope |
| --- | --- | --- |
| Unit | Vitest, pytest | Services, state machine, hashing, risk rules, wording helpers |
| Integration | Supertest + Testcontainers (Postgres, Redis) | Modules with real DB; Gmail client mocked at HTTP |
| Contract | OpenAPI diff in CI; Pact-style tests for AI service | API ↔ clients, API ↔ AI |
| End to end | Playwright | Core flows (see below); runs against local stack with fake Gmail |
| AI evals | Custom harness | Extraction, classification, drafting (7.6) |
| Accessibility | axe in Playwright | Every screen |
| Visual | Playwright screenshots compared with the boards in each screen pull request (ADR 0014); automated comparison **[ASSUMPTION, planned]** | Every screen |
| Security | Semgrep, dependency audit, secret scan | CI |

Core E2E flows: connect inbox → scan → company list; draft → edit → approve → send; reply arrives → label → tracker updates; day-30 follow-up; admin low-confidence review; admin reveal with reason → audit entry; ticket raise → admin reply → user sees it; public leaderboard hides companies under 10 requests.

A **fake Gmail** server (`scripts/fake-gmail`) provides deterministic data for local development and tests.

Coverage targets **[ASSUMPTION]**: 80% lines on services; 100% on the request state machine and the approval/send guard.

## 12. CI/CD and delivery

**Today** (`.github/workflows/ci.yml`)
- Runs on every pull request, on pushes to `main` and `phase-*`, and daily at 02:30 UTC (so date-dependent failures show on their own). Pushes to other branches run nothing until a pull request is open.
- Job `js`: lint (ESLint and the wording lint), typecheck, OpenAPI drift check, unit and integration tests with Postgres, script tests.
- Job `e2e`: Playwright (Chromium) against a fake Google and Gmail and a dedicated database; the report is kept on failure.
- Job `ai`: ruff, mypy, pytest.

**Planned**
- AI evals and security scans (dependency and secret scanning).
- PR rules: one approving review (self-review checklist while solo), green CI, PR template completed, ADR for architectural changes.
- Deployments: frontends via host preview + production on merge; API and AI via container build, migration step, health check, rollback on failed health. No deployment exists yet.
- Database migrations: forward-only, reviewed, run in CI against a copy of staging schema; expand/contract for breaking changes.
- Feature flags for risky features (today: environment variables and wording constants, 7.5).
- Versioning: Conventional Commits; generated changelog; tags per release.

## 13. Local development

```
cp .env.example .env
make up            # postgres, redis (and later: fake-gmail, mailpit)
pnpm install
pnpm dev           # all apps and API
cd services/ai && uv sync && uv run fastapi dev app/main.py
```
- Seed script `scripts/seed.ts` creates sample companies (clearly fictional), a test user, and example requests.
- All sample data is fictional and labelled.

## 14. Performance and scalability (v1 scale: ≤ 100 users)

- Single instance API and worker is acceptable; keep the design stateless so it can scale horizontally.
- Scan throughput bounded by Gmail quotas; queue with concurrency limit per inbox.
- Cache the public leaderboard for 5 minutes.

## 15. Migration and risk plan

| Risk | Plan |
| --- | --- |
| Gmail verification not obtained | Stay in test mode; add manual "forward receipts" fallback **[OPEN]** |
| Vendor lock-in | Interfaces around LLM, email, storage; Docker everywhere |
| LLM cost spikes | Per-request token caps, caching of company enrichment, batch classification |
| Hosting choice changes | Docker images and env-only config |

## 16. Open technical questions

1. Core API framework: Fastify (proposed) vs NestJS.
2. ORM: Drizzle (proposed) vs Prisma.
3. Hosting vendors for API/AI/Postgres/Redis.
4. Embedding model and LLM provider terms (retention).
5. ~~Gmail push versus polling.~~ Decided: polling now; push is planned beside it (roadmap 12.6).
6. ~~Persist reply subject lines~~ Decided: no.
7. ~~Reply text~~ Decided: opt-in, memory only (ADR 0012).
8. Backups and retention periods.
