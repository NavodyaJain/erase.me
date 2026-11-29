# 0007 "Must keep" is two different things
Status: accepted · 2026-11-29 · PRD 4.3.4, F5, F6 · TRD 7.5

## Context
The PRD used "Must keep" for lenders and brokers that may have to keep records by law, and allowed a request. The build used
`must_keep` for accounts a person needs (for example the account provider) and offers no request.

## Decision
| Label | Applies to | Request | State |
| --- | --- | --- | --- |
| **Needed for your account** | Accounts needed to keep the person's access or this service working | Blocked | Built (`companies.must_keep`) |
| **May have to keep records** | Lenders, brokers and others that may be required to retain records | Allowed, with hedged wording that asks what is kept, why and for how long | To be built |

Neither ever shows a promise of deletion. The words "Must keep" are no longer used on their own.

## Consequences
- A second attribute is needed beside `must_keep`; until it exists, such companies are treated like any other, so no real
  lender or broker should be added to the directory without it.
- Registry rule: a user's report that the company cited a legal record-keeping reason is shown as such, not as a failure (ADR 0011).
- The wording for "May have to keep records" needs the owner's review before it can be sent.
