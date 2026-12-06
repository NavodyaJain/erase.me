'use client';

import { Alert, Button, buttonClass, Card, Chip, Skeleton, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { copy } from '@/copy/en';
import { ConsentPanel } from './ConsentPanel';
import { ErrorNotice } from './ErrorNotice';
import { InboxRow } from './InboxRow';
import { useInboxes, useStartConnect, useStartScan } from '@/lib/hooks';
import { PageHead } from './PageHead';
import { AutoResyncNotice, ScanLimits } from './ScanAgain';
import { useWide } from '@/lib/wide';
import { NavIcon } from './NavIcon';
import { SampleLabel, useInert } from './SampleScreen';

/** Connect inboxes (PRD F1, F2): the inbox list with scan progress, the plain consent panel, and connect and disconnect. */
export function ConnectScreen() {
  const inboxes = useInboxes();
  const startConnect = useStartConnect();
  const startScan = useStartScan();
  const inert = useInert();
  const wide = useWide();
  const params = useSearchParams();
  const justConnected = params.get('inbox') === 'connected';
  const autoStarted = useRef(new Set<string>());
  // Which automatic starts failed, per inbox: one start's failure must not be lost when another succeeds.
  const [autoFailed, setAutoFailed] = useState<ReadonlyMap<string, unknown>>(new Map());

  // Right after Google sends the person back, scan any inbox that has never been scanned (once each).
  useEffect(() => {
    if (!justConnected || !inboxes.data) return;
    for (const inbox of inboxes.data) {
      if (inbox.status === 'connected' && inbox.lastScanAt === null && !autoStarted.current.has(inbox.id)) {
        autoStarted.current.add(inbox.id);
        startScan.mutateAsync(inbox.id).catch((error: unknown) => setAutoFailed((failed) => new Map(failed).set(inbox.id, error)));
      }
    }
    // startScan.mutateAsync is stable and the ref guards repeats, so only the inputs below matter.
  }, [justConnected, inboxes.data]);

  const list = inboxes.data ?? [];
  const live = list.filter((i) => i.status !== 'disconnected');
  const canContinue = live.some((i) => i.status === 'connected');

  function connect() {
    startConnect.mutate(undefined, { onSuccess: (url) => window.location.assign(url) });
  }

  const busy = startConnect.isPending || startConnect.isSuccess;
  const addButton = (primary: boolean) => (
    <Button variant={primary ? 'primary' : 'secondary'} block loading={busy} onClick={connect}>
      {live.length ? <NavIcon name="plus" /> : null}
      {busy ? copy.connect.redirecting : live.length ? copy.connect.addAnother : copy.connect.add}
    </Button>
  );

  return (
    <div className="page connect-page">
      <div className="step-line only-phone">
        {copy.connect.step}
        <span aria-hidden="true">
          <i className="is-done" />
          <i />
        </span>
      </div>
      <PageHead
        title={wide ? copy.connect.titleWide : copy.connect.title}
        sub={wide ? copy.connect.subWide : copy.connect.sub}
        // On a wide screen this sits in the title bar; on a phone the style sheet holds it at the foot.
        actions={
          canContinue ? (
            <Link href="/overview" className={buttonClass('primary', true)}>
              {copy.connect.seeWhatWeFound}
            </Link>
          ) : null
        }
      />

      {justConnected ? <Alert tone="good">{copy.connect.connected}</Alert> : null}
      <AutoResyncNotice />

      <div className="connect-grid">
        <div className="connect-list">
          <Card title={copy.connect.listTitle} aria-label={copy.connect.listTitle}>
            {live.length ? <span className="muted connected-count">{copy.connect.connectedCount(live.length)}</span> : null}
            {inboxes.isPending ? (
              <div role="status" className="stack">
                <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
                <Skeleton height={20} width="60%" />
                <Skeleton height={20} width="45%" />
              </div>
            ) : inboxes.isError ? (
              <ErrorNotice error={inboxes.error} onRetry={() => void inboxes.refetch()} />
            ) : live.length === 0 ? (
              <p className="muted">{copy.connect.empty}</p>
            ) : (
              <ul className="list">
                {live.map((inbox) => (
                  <InboxRow
                    key={inbox.id}
                    inbox={inbox}
                    autoStartError={autoFailed.get(inbox.id)}
                    onRetried={() =>
                      setAutoFailed((failed) => {
                        const rest = new Map(failed);
                        rest.delete(inbox.id);
                        return rest;
                      })
                    }
                  />
                ))}
              </ul>
            )}
          </Card>
          <ScanLimits />
        </div>

        {/* What is read and kept comes before the button that leads to Google (F1-AC2). */}
        <div className="connect-consent">
          <ConsentPanel short />
          {startConnect.isError ? <ErrorNotice error={startConnect.error} /> : null}
          {addButton(!canContinue)}
        </div>

        <div className="connect-how">
          <Card title={copy.connect.howTitle} headingLevel={2}>
            <ol className="how-steps">
              {copy.connect.steps.map(([title, body], i) => (
                <li key={title} data-next={i < 2}>
                  <span aria-hidden="true">{i + 1}</span>
                  <div>
                    <b>{title}</b>
                    <p>{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="connect-first only-phone">
          <div className="sample-card">
            <div className="sample-card-head">
              <h2>{copy.connect.showFirst}</h2>
              <SampleLabel />
              <button type="button" className="card-link" onClick={inert.say}>
                {copy.connect.edit}
              </button>
            </div>
            <ul className="priority-list">
              {copy.connect.priorities.map(([label, level, tone]) => (
                <li key={label}>
                  <span>{label}</span>
                  <Chip tone={tone}>{level}</Chip>
                </li>
              ))}
            </ul>
            <p className="muted">{copy.connect.showFirstNote}</p>
          </div>
          <p className="muted">{copy.connect.workspace}</p>
        </div>
      </div>
      {inert.toast}
    </div>
  );
}
