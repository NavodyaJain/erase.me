# ADR 0022: admin sign-in, roles, audit log and IP allowlist in the API

2026-12-12 · Owner request (roadmap 3.1 and 3.8, back end) · PRD F11, TRD 5 and 8.1

## Decision
- **Staff are not users.** Staff live in their own tables (`admin_users`, `admin_sessions`, `admin_oauth_states`), with
  their own session cookie (`erase_admin`, `__Host-erase_admin` over https; host-only, `SameSite=Strict`, `HttpOnly`) and
  their own CSRF token. A user cookie is never accepted on `/v1/admin/...`, and an admin cookie never anywhere else.
  The admin app has its own origin (`ADMIN_WEB_ORIGIN`), which must differ from `WEB_ORIGIN`, and CORS answers it on admin
  routes only.
- **Sign-in is Google, then a code.** Google proves the address; the address must already be on the staff list, and the
  first sign-in ties it to that Google account (`google_sub`), so a later sign-in from another Google account at the same
  address is refused. The session is `pending_2fa` until a six-digit TOTP code (RFC 6238, SHA-1, 30 s) is accepted; then a
  new token is issued and the pending one stops working. At first sign-in the person sets up the authenticator; its secret
  is sealed with the token vault (context `admin_totp:<id>`) and is never shown again. A code is used once (`totp_last_step`
  only moves forward). Five wrong codes end that sign-in. A session lasts 8 hours from the code and is never extended.
- **Roles.** `owner`, `operator`, `support`. Today only an owner can read the audit log and manage staff; the operator and
  support screens arrive with their own rows (3.2 to 3.7) and get their checks then. Nobody changes their own role, status
  or authenticator. Disabling someone or resetting their authenticator ends their sessions at once.
- **Audit log, views included.** Every sign-in, refusal, second-factor event, staff change and every look at the staff list
  or the audit log is written to `audit_log` with the actor, role, request id and IP **before** the answer is sent. A refused
  sign-in records no address. No code, secret or email body is ever recorded.
- **The first owner** is added from the command line (`pnpm --filter @erase/api admin add-owner <email>`), once: it refuses
  if an active owner exists. `reset-2fa <email>` is the way back for an owner who lost their authenticator.
- **IP allowlist in the API (3.8).** Every `/v1/admin/...` route refuses a caller outside `ADMIN_IP_ALLOWLIST` (addresses or
  CIDR ranges, IPv4 and IPv6) with 403 `ip_not_allowed`, before anything else, signed in or not. Empty means this machine
  only. In staging and production it is required once `ADMIN_WEB_ORIGIN` is set. The caller's address comes from the socket
  unless `TRUST_PROXY_HOPS` says how many proxies to trust for `X-Forwarded-For`; a forged address to the left of those is
  ignored. The edge allowlist (the same list at the load balancer) is part of 2A.5.

## Why
F11 asks for a separate admin with a second factor, roles and a log of every view, and TRD 8.1 for an allowlist at the edge
and in the API. Keeping staff out of the users table means no user can be promoted by a bug, and a leaked user session can
never reach admin. TOTP needs no SMS provider and no new dependency (`node:crypto` and `node:net` cover it).

## Not yet
- The admin screens (3.1 **[board]**) wait for the boards.
- Expired admin sessions and sign-in states are not yet removed by the purge job (OPEN-QUESTIONS).
