# ADR 0020: real sending is owner-only, behind an allowlist

2026-12-06 · Owner request (roadmap 1.10 and 1.11) · PRD F6, TRD 8

## Decision
- **Wording sign-off (1.10, P0.3).** The owner supplied the statute paragraph and asked for it and the follow-up wording to
  be signed off. `STATUTE_CITATION.verified` and `FOLLOWUP_WORDING.signedOff` are `true` in code. The paragraph is part of
  the draft body, so it is part of the approved draft hash: a change to it is a change to the draft.
- **Real sending is owner-only (1.11).** A real send happens only when **all** of these hold, and any other case is a
  labelled test send:
  1. `ALLOW_REAL_SEND=true` (off by default; refused when `NODE_ENV` is `test`);
  2. the sending account's email is in `REAL_SEND_ALLOWLIST` (comma separated, read only from the environment, empty by
     default, so nobody);
  3. the contact is `verified`, an email contact, and checked within 365 days (never `auto_found`, never stale, never a web
     form);
  4. the exact draft hash is approved, and nothing changed after approval;
  5. `STATUTE_CITATION.verified` and `FOLLOWUP_WORDING.signedOff` are both `true`;
  6. the company is not a sample company, and the daily cap (`REAL_SEND_DAILY_CAP`) has room.
- **Test send is the fallback.** In development and test an account that fails (2) or (5) gets the fake sender, and the
  screen says "Test send". In staging and production it is refused (`real_send_blocked`), so nobody believes a message went out.
- **The screen says which.** `RequestView.sendMode` is `real`, `test` or `unavailable`. Review and send, and the request
  page, show a "Real send" banner when it is `real`, and a "Real send" note after one.
- **Gmail permission.** If the connected Gmail did not grant `gmail.send`, the request says so and asks the owner to
  reconnect Gmail (`send_permission_missing`).
- **Recording.** A real send is recorded like any other: a `sent` event with the draft version and `delivery: "real"`, and
  an audit entry. No message text is stored.

## Why
The product is not ready for other people's real requests: contacts are still being checked, the admin, support and
privacy reviews are not built (stages 2A, 3, 3A), and the first real sends are the project's Gate 1, to be made from the
owner's own inbox. An allowlist limited to one account makes that safe to switch on without a code change, and switching it
off again is deleting one line in a git-ignored file.

## Not checked
The statute paragraph and the sections it names (11(1), 12, 12(3)) were supplied by the owner and **were not checked against
the official Act text by the assistant**: India Code and MeitY refused automated access. The owner is the one who verified
and signed them off. The Act's commencement is recorded in PRD section 13.

## Limits
- The allowlist is by account email. It is not a role, and a changed Google email is not on it.
- A test send in development is never a reason to believe a company was contacted.
- Real follow-ups use the same gates and the same allowlist.
