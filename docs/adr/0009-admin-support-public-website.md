# 0009 Admin platform, support and the public product website
Status: accepted · 2026-11-29 · PRD 6, F11, F12, F13 · TRD 6.3, 8.2

## Context
These were agreed in discussion but only partly written down.

## Decision
- **Admin platform** (admin.erase.me): performance, users, directory CMS, content CMS, operations, roles, and an audit log
  that records **views** of user data as well as changes.
- **Support**: a help centre (support.erase.me), "Report a problem", and a support inbox inside admin. Staff tools stay out of
  the public site (ADR 0005).
- Two public websites, separate: the **portfolio site** (product.erase.me, PRD F13, static, ADR 0004: case study, roadmap,
  research, build log) and the **consumer landing page** (erase.me, PRD F10).

## Open
- What "performance" measures, what "operations" covers beyond requests and bounces, and the role list (PRD has Owner,
  Operator, Support agent).
- Whether "Report a problem" in the app creates a ticket or sends an email at first.

## Consequences
- All of this is in launch scope and has its place in the build order (ADR 0010, docs/ROADMAP.md). It replaces the earlier
  idea that admin and support tooling wait for a trigger.
- Admin never sends a request or a follow-up: only the user approves and sends (PRD 4.3.1).
