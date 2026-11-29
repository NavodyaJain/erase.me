# 0006 The Aadhaar map is built from headers and the user's word
Status: accepted · 2026-11-29 · PRD F5, section 8 · TRD 6.4, 7

## Context
People want to see which companies may have their Aadhaar. Erase.me reads message headers only and stores no message text
or ID numbers.

## Decision
- The map is built from two sources only: **message headers** (company category and signal types) and **what the user says**.
- Each company on the map has one status, always shown with its source:

| Status | Meaning | Source |
| --- | --- | --- |
| likely | Inferred; the company may hold it | Headers |
| you-said | The user's memory that they gave it to this company | User |
| confirmed | The user checked it themselves, in the account, a form or a document | User |
| company-confirmed | The user reports that the company's reply confirmed it | User's report. Never read from reply text |

- No Aadhaar number, part of a number, document or image is stored.
- No status is ever derived from a message body or a reply.

## Not in launch scope: body scan
An opt-in scan of message bodies is **not** in launch scope. It is recorded as a future experiment: analysis on the user's own
device only, nothing sent or stored by Erase.me. It needs its own privacy review, consent design and a check of Google's
requirements before any work starts. It would change PRD F2-AC4 and section 8, and TRD 6.6.

## Consequences
- Coverage is limited and must say so: "likely" is a hint, and a company absent from the map is not shown to be clear.
- "Company-confirmed" is displayed as "Reported by you" and is not publishable as a fact about the company.
- The map is part of F5 and is built in the value-features stage (docs/ROADMAP.md).
