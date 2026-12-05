# ADR 0018: tracking a request the person submits through a form

2026-12-05 · Owner request.

## Decision
- **"I submitted this"** records the date on the request page and on the form-only company's screen, for the draft shown
  there (the exact draft hash, as before). The request reads "Submitted by you (form)" and counts as waiting.
- **An unchecked or year-old form contact does not stop that record**, or the record of a form follow-up. The app sends
  nothing: the person already filled in the form. Approving and sending email to such a contact stay refused (PRD F6-AC8).
- **A possible reply** is a message received after the submission date, from the company's own domain or its form's
  domain, that is not mailing-list mail. Only its id, time and sender domain are stored. It never changes the status: the
  person confirms or sets it aside.
- **At 30 days** with no confirmed reply the request, the list and the Overview say so.

## Limits
- A company that answers from another domain (a help-desk service, say) is not found.
- Account mail from the company's domain that is not a mailing list can be offered; the person says no.
- At most 25 messages per request are looked at in one check.
