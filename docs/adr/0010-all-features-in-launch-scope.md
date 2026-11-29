# 0010 All planned features are in launch scope
Status: accepted · 2026-11-29 · Owner decision · PRD 1.2, sections 5 and 9

## Context
The PRD built a thin slice first and brought other features back only when a trigger happened.

## Decision
- There is no "deferred, on trigger". Every feature in the PRD, plus the admin platform, CMS, support, the Aadhaar map and
  the public websites, is **in launch scope**.
- Erase.me launches only when everything is built **and** the PRD gates are met.
- Phases 0 to 3 stay as **validation gates**. They no longer limit what is built.
- The build order is in `docs/ROADMAP.md` (proposed), ordered by dependency, starting by making the thin slice real.

## Not covered
These were never planned product features and stay out: the opt-in body scan (a future experiment, ADR 0006), the PRD's
non-goals, and sharing the public record with government or researchers.

## Consequences
- Evidence about the main claim could arrive late. The order puts a real send from the owner's inbox first, and the AI
  service may start from that point.
- The PRD's 12-week schedule no longer holds. **[OPEN]** new dates.
- Public launch brings Google verification for the restricted Gmail scope, legal review of the registry, and inbound mail
  infrastructure for aliases into scope.
- Hindi, listed in the old deferred table, is included. **[OPEN]** confirm.
