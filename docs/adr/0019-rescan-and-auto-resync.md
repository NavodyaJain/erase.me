# ADR 0019: rescan and automatic rescan

2026-12-06 · Owner request (roadmap 1.13) · PRD F2, TRD 6.5

## Decision
- **Scan again** is on the Overview (for every connected inbox) and on Connect (per inbox), with "Last scanned <date and
  time>" and the scan limit (`SCAN_MAX_MESSAGES`, `SCAN_WINDOW_YEARS`) beside it.
- A company is **new since the last scan** when its row first appeared during the latest finished scan of its inbox and an
  earlier finished scan exists. The first scan marks nothing. A later scan that finds nothing clears the mark.
- **Keep, Not mine, and sent requests are untouched.** A rescan only merges detections: it never changes `kept_at`,
  `status` or a request. A company marked Not mine stays out of the list.
- **Automatic rescan** per inbox: every 6, 12 or 24 hours, or Off. **The default is 24 hours.** It starts from the last
  scan, so an inbox never scanned is left to its first scan, which the person starts.
- **A scheduler task** (`auto-resync`, every 15 minutes) starts a scan for each due inbox, at most 20 a run. It holds a
  Postgres advisory lock (like the other tasks), so two runs never overlap; a scan already queued or running is never
  doubled (one active scan per inbox).
- **Back-off on failure:** a failed scan waits 15 minutes before the next automatic try, doubling to a ceiling of six hours.
  A scan that finishes clears it.
- **It stops** for an inbox that is disconnected, whose grant was revoked (status `error`), or whose account is being
  deleted. Such an inbox is never due.
- **A one-time notice** is shown per inbox the first time automatic rescans are on (they are by default), until the
  person chooses "Got it". The consent panel gains a fifth statement, "How often": rescans follow the chosen schedule,
  every 24 hours unless changed, and read headers only.

## Unchanged
Headers only and no message text stored; real sending off; nothing sent without approval of the exact draft. A rescan
never drafts, approves or sends.

## Limits
- The 15-minute check means a rescan may start up to 15 minutes after its due time.
- The notice is per inbox, not per account: a newly connected inbox shows it once.
- The schedule is per inbox. There is no account-wide setting.
