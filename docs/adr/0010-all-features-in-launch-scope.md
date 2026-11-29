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
- A **staging deployment and test users (Gate 2) come right after Gate 1 and the value features**. Aliases and leak trace
  come after test users, so test users do not wait on inbound mail. Updated with ADR 0013 and 0014: test users need design
  alignment, staging, contacts intelligence with the admin items it needs, and the legal pages; the rest of the value features
  continue while they test. The legal pages are built early. The remaining stages are
  built while test users run. This changes when evidence arrives, not what launch needs: **every stage built and every gate
  met**.
- **Gate 0 does not block the build.** It blocks inviting test users, and any claim that the need is confirmed.
- **Hindi is in scope**, after the English wording is final.
- The **portfolio site (F13)** is the project's main deliverable and is its own track, starting now.

## Not covered
These were never planned product features and stay out: the opt-in body scan (a future experiment, ADR 0006), the PRD's
non-goals, and sharing the public record with government or researchers.

## Consequences
- The order puts a real send from the owner's inbox first, then test users early; the AI service may start from Gate 1.
- Before the first test user: privacy policy, terms and grievance contact, and a privacy and security review (PRD section 13).
- The PRD's 12-week schedule no longer holds. **[OPEN]** new dates.
- Public launch brings Google verification for the restricted Gmail scope, legal review of the registry, and inbound mail
  infrastructure for aliases into scope.
