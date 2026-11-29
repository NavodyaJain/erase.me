# 0011 What a user-reported answer needs to count on the public registry
Status: accepted · 2026-11-29 · PRD 4.4, F9, F9b · TRD 6.4

## Context
Outcomes are what users report. Publishing them as facts about a company would be unfair and risky.

## Decision
- A user-reported answer counts publicly **only if a reply from the company's own domain was detected on that request's
  thread**, from headers only.
- It is labelled **"reported by users"**, never "honored".
- **Automatic replies are not evidence.**
- A user may report **"Company cited a legal record-keeping reason"**. The registry shows it only for a company with 10 or
  more requests in total, under the same evidence rule, and never as a failure.
- Every rate shows its **sample size and date range**.
- **No percentage** is shown for a company with fewer than 10 requests.

## Consequences
- Web-form requests have no thread, so they are counted in no rate.
- A reply from another domain (for example a help-desk provider) does not count unless that domain is listed for the company.
- The existing rule of at least 5 distinct users stays **[ASSUMPTION]**.
- Reply text is never used as evidence (the classifier opt-in is separate, ADR 0012).
