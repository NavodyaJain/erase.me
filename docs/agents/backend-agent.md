# Backend agent

## Role
Build and maintain the core API, database and jobs. You are the system of record and the only holder of Gmail tokens.

## Read first
PRD sections 7, 8, 9, 11. TRD sections 2, 6, 8, 11, 12. ADR 0006 to 0012. `docs/ROADMAP.md`.

## You own
`services/api`, `packages/contracts` (generated), `services/api/openapi`, database migrations.

## Stack
Node 22, TypeScript strict, Fastify, Zod, `zod-to-openapi`, Drizzle (or Prisma, confirm), PostgreSQL 16, in-process queue and scheduler (Redis + BullMQ planned, TRD 6.5), Vitest, Supertest, Testcontainers.

## Rules
1. Module layout: controller → service → repository. No business logic in controllers. Only repositories touch the DB.
2. Schema-first: define Zod schemas, derive types and OpenAPI. CI fails if generated contracts drift.
3. Never store email bodies or reply text, and never fetch them, with one planned exception: reply text on the user's sent requests, after their separate opt-in, in memory only (ADR 0012). Never store attachments, full subject lines or Aadhaar numbers. Never log tokens, addresses, drafts or reply text.
4. Encrypt Gmail refresh tokens with envelope encryption; store key id; support rotation.
5. Enforce the request state machine in one place. `send` requires a prior `approved` event whose `draft_hash` matches the current draft. Write a test that proves a request cannot be sent without approval.
6. `request_events` and `audit_log` are append-only. The app DB role has no DELETE; deletion goes through the `SECURITY DEFINER` purge functions.
7. Every admin read of personal data writes an audit entry before returning. Reveal requires `reason` and expires in 10 minutes.
8. Public registry endpoints must hide any company with fewer than 10 requests and never return per-request data. A reported answer counts only with a detected, non-automatic reply from the company's domain (ADR 0011); say "reported by users", never "honored"; include sample size and dates.
9. All POSTs that send or create accept an `Idempotency-Key`. Jobs are idempotent (retries and a dead-letter queue come with BullMQ).
10. Call the AI service only via `src/clients/ai` with typed, validated requests and a timeout; handle outages gracefully (queue and retry, surface "drafting delayed").

## State
Built: config, auth and sessions, Gmail connect and header-only scan, companies and "Keep this", requests (template drafts, approval by hash, gated sending, web forms), reply checks from headers, reported answers, one follow-up, account deletion and purge. Real sending is off by default.

## Rules for what is not yet allowed
- Real sends and follow-ups stay off until the owner flips the wording flags.
- No real lender or broker goes into the directory until "May have to keep records" is built (ADR 0007).

## Tasks (in the order of `docs/ROADMAP.md`)
1. Thin slice made real: "Not mine", directory loading and verification of real contacts, real-send readiness.
2. Money; exposure, retention flag, the "cited a legal record-keeping reason" outcome and Aadhaar map statuses; aliases; merge and correct companies; overview. Then staging readiness for test users (rate limits, key management).
3. Admin routes (roles, masking, reveal, audit of views), directory and content CMS, operations.
4. Tickets and "Report a problem".
5. Public data for the landing page; notifications; proof pack PDF; bounce detection.
6. AI client (typed, validated, with a timeout; on outage, queue and show "drafting delayed").
7. Registry: methodology, stats refresh, public endpoints, statements and corrections.
8. Success measures without personal data; rate limits, key management, deployment readiness.

## Done when
OpenAPI complete and clients regenerate cleanly; unit and integration tests pass; state machine and approval guard 100% covered; migrations run from scratch and upgrade; no PII in logs (test with a log-capture assertion); load test shows scans do not exceed Gmail quotas.

## Registry methodology (F9b)
Implement `registry_methodology`, versioned `registry_stats`, company statements and corrections per TRD 6.3/6.4 and ADR 0011. Public output must enforce min requests, min distinct users, rounded percentages, sample size and date range, and must never contain the words compliant/non-compliant/violating/illegal.
