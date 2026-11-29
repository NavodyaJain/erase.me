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
- A **staging deployment and test users (Gate 2) come early**, before most remaining features. They need: Gate 1, design
  alignment (ADR 0014), contacts intelligence (ADR 0013), "May have to keep records" (roadmap 2.2), admin items 3.1, 3.3,
  3.5, 3.6 and 3.8, the legal pages (built early) and Gate 0. The other value features continue while they test; aliases and
  leak trace come after them, so test users do not wait on inbound mail. This changes when evidence arrives, not what launch
  needs: **every stage built and every gate met**.
- **Gate 0 does not block the build.** It blocks inviting test users, and any claim that the need is confirmed.
- **Hindi is in scope**, after the English wording is final.
- The **portfolio site (F13)** is the project's main deliverable and is its own track, starting now.

## Not covered
These were never planned product features and stay out: the opt-in body scan (a future experiment, ADR 0006), the PRD's
non-goals, sharing the public record with government or researchers, and Calendar and Drive connectors (ADR 0015).

## Consequences
- The order puts a real send from the owner's inbox first, then test users early; the AI service may start from Gate 1.
- Before the first test user: privacy policy, terms and grievance contact, and a privacy and security review (PRD section 13).
- The PRD's 12-week schedule no longer holds. **[OPEN]** new dates.
- Public launch brings Google verification for the restricted Gmail scope, legal review of the registry, and inbound mail
  infrastructure for aliases into scope.
