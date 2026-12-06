'use client';

import { Alert, Button } from '@erase/ui';
import { copy } from '@/copy/en';
import { formatDateTime } from '@/lib/format';
import { isScanActive, useAutoResync, useInboxes, useLatestScan, useScanAll, useScanLimits } from '@/lib/hooks';
import { ErrorNotice } from './ErrorNotice';

/** What a scan reads at most, so nobody wonders why a very old mailbox is not all there. */
export function ScanLimits() {
  const limits = useScanLimits().data;
  if (!limits) return null;
  return <p className="muted scan-limit">{copy.connect.limit(limits.maxMessages.toLocaleString('en-GB'), limits.windowYears)}</p>;
}

/** The one-time notice, once automatic rescans are on. It stays gone once dismissed. */
export function AutoResyncNotice() {
  const inboxes = useInboxes().data ?? [];
  const { dismiss } = useAutoResync();
  const pending = inboxes.find((i) => i.status === 'connected' && i.autoResyncNoticePending);
  if (!pending) return null;
  const a = copy.connect.auto;
  return (
    <Alert tone="info" title={a.noticeTitle}>
      <p>{a.noticeBody(a.noticeEvery(pending.autoResyncHours))}</p>
      <div className="row" style={{ marginTop: 'var(--space-2)' }}>
        <Button variant="secondary" loading={dismiss.isPending} onClick={() => dismiss.mutate(pending.id)}>
          {a.gotIt}
        </Button>
      </div>
    </Alert>
  );
}

function ScanningFlag({ inboxId }: { inboxId: string }) {
  const scan = useLatestScan(inboxId).data;
  return scan && isScanActive(scan.status) ? <span className="muted">{copy.overview.list.scanning}</span> : null;
}

/** "Scan again" for every connected inbox, with when they were last scanned, and the limit. */
export function ScanAgain() {
  const inboxes = useInboxes().data ?? [];
  const scan = useScanAll();
  const connected = inboxes.filter((i) => i.status === 'connected');
  if (connected.length === 0) return null;
  const last = connected.map((i) => i.lastScanAt).filter((x): x is string => x !== null).sort().at(-1);
  return (
    <div className="scan-again">
      <div className="row">
        <Button variant="secondary" loading={scan.isPending} onClick={() => scan.mutate(connected.map((i) => i.id))}>
          {copy.overview.list.scanAgain}
        </Button>
        <span className="muted">{last ? copy.connect.lastScanned(formatDateTime(last)) : copy.connect.neverScanned}</span>
        {connected.map((i) => (
          <ScanningFlag key={i.id} inboxId={i.id} />
        ))}
      </div>
      {scan.isError ? <ErrorNotice error={scan.error} /> : null}
      <ScanLimits />
    </div>
  );
}
