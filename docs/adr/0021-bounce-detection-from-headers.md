# ADR 0021: bounce detection from headers only

2026-12-12 · Roadmap 8.1 · PRD F6, F7; TRD 6.6 and the `bounce-detect` job

## Decision
- **Where.** Bounces are found by the reply check (`poll-replies`), on the Gmail thread of each sent email request that is
  still waiting (`sent` or `no_reply`). There is no separate job and no extra Gmail call.
- **What counts as a bounce.** A message on the thread that answers our message (In-Reply-To or References has our
  Message-ID; any message when that id was never learned) **and** whose `X-Failed-Recipients` header names the address the
  request went to. Two headers are added to the thread read: `Content-Type` and `X-Failed-Recipients`. Still no subject,
  snippet or body.
- **What does not.** A delivery report (`multipart/report; report-type=delivery-status`) with no failed recipient, which is
  how a delay notice looks; a failure for another address; a notice about some other message. These say only that
  delivery is still being tried, or say it in a body that is not read.
- **Never a reply.** A delivery report, a message with `X-Failed-Recipients`, and mail from a `mailer-daemon@` or
  `postmaster@` address are now automatic mail. Before this, such a notice could have moved a request to
  `reply_received` as if someone had answered.
- **What happens.** In one transaction on the locked request:
  1. the request moves `sent` or `no_reply` to `bounced`, with a `bounced` event (actor `system`) that keeps only the
     notice's Gmail id and time, the state it came from and `detectedBy: "headers"`;
  2. the company's contact is set to `bounced`, but only while it is still the address the request went to.
  A request the person has reported on, a closed one, and any request of an account in deletion are left alone.
- **Effects that already existed.** A `bounced` contact blocks drafting and sending to it for everyone
  (`contact_bounced`), and the local contacts file does not bring it back. A bounced request is not open, so the company
  can get a new request once its contact is fixed. The web shows the status as "Did not arrive".
- **State machine.** `no_reply -> bounced` is now allowed (a follow-up goes to the same contact). Nothing else changed.

## Why
A wrong grievance contact is the product's failure, not the company's (PRD 4.4, registry rule 5), and it should stop
other people's requests going to the same dead address. Reading the failure from headers keeps the "no message bodies"
rule. `X-Failed-Recipients` is set by Gmail and the common mail servers on a permanent failure and names the address, so
it is precise. A delay notice looks the same as a failure from its content type alone, so the content type is used only
to keep the notice from counting as a reply.

## Limits
- A server that reports a failure without `X-Failed-Recipients`, or outside the thread, is not caught. The request stays
  `sent`, and the person can still report it (stage 3A, "Report a wrong contact", is where that lands).
- One person's bounce flags the shared contact. Until the admin directory (3.3) and the review queue (3A.3) exist, a
  flagged contact is fixed in the local contacts file and the company row by hand.
- The bounce screen state (board "bounce state", `design/BOARD-UPDATES.md` section 4, item 6) and the admin task (8.2)
  are not built. The feedback into contacts intelligence is 3A.5.
