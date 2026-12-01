'use client';

import type { RequestListItem } from '@erase/contracts';
import { buttonClass, Card, Skeleton, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useState } from 'react';
import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';
import { useRequests } from '@/lib/hooks';
import { ErrorNotice } from './ErrorNotice';
import { StatusChip } from './RequestParts';
import { type Filter, isUnsent, matches, replyDueDate, summarise } from '@/lib/tracking';
import { PageHead } from './PageHead';

const FILTERS: readonly Filter[] = ['all', 'needs_you', 'waiting', 'erased'];

/** Where a request is on the way from sent to an answer the person recorded. Said in words as well as shown. */
function Progress({ item }: { item: RequestListItem }) {
  if (!item.sentAt) return null;
  const answered = item.status.startsWith('replied_');
  const step = answered ? 3 : item.status === 'reply_received' ? 2 : 1;
  const label = [copy.tracker.progress.sent, copy.tracker.progress.replied, copy.tracker.progress.reported][step - 1] as string;
  return (
    <span className="progress-steps" data-step={step} role="img" aria-label={copy.tracker.progressLabel(label)}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= step ? 'is-done' : undefined} />
      ))}
    </span>
  );
}

/** One line under the company name: what is going on, in words. */
function rowNote(r: RequestListItem): string {
  if (r.followup.state === 'drafted' || r.followup.state === 'approved') return copy.tracker.rowFollowupDraft;
  if (r.followup.canCreate) return copy.tracker.rowFollowupDue;
  const when = r.sentAt ? (r.channel === 'web_form' ? copy.requests.submittedOn : copy.requests.sentOn)(formatDay(r.sentAt)) : formatDay(r.createdAt);
  const waiting = r.status === 'sent' || r.status === 'no_reply';
  if (waiting && r.replies.automaticCount > 0 && r.replies.count === 0) return `${when} · ${copy.tracker.rowAutomatic}`;
  const due = replyDueDate({ status: r.status, replyCount: r.replies.count, followupState: r.followup.state, dueAt: r.dueAt });
  return due ? `${when} · ${copy.tracker.rowDue(formatDay(due))}` : when;
}

export function RequestsList() {
  const list = useRequests();
  const items = list.data ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const shown = items.filter((r) => matches(r, filter));
  const summary = summarise(items);
  const due = items.find((r) => r.followup.canCreate);
  const unsent = items.some((r) => isUnsent(r.status));
  // Under the title: the reminder about approval while a draft waits, otherwise what has happened so far.
  const sub = unsent ? copy.requests.sub : items.length > 0 ? copy.tracker.counts(summary.sent, summary.reportedErased) : null;
  return (
    <div className="page">
      <PageHead
        title={copy.requests.title}
        sub={sub}
        actions={
          unsent ? (
            <Link href="/requests/review" className={buttonClass('primary')}>
              {copy.requests.reviewTitle}
            </Link>
          ) : null
        }
      />
      {items.length > 0 ? (
        <dl className="summary-strip" aria-label={copy.tracker.summaryLabel}>
          {(
            [
              [copy.tracker.sent, summary.sent, 'ink'],
              [copy.tracker.replied, summary.replied, 'accent'],
              [copy.tracker.waiting, summary.waiting, 'warn'],
              [copy.tracker.erased, summary.reportedErased, 'good'],
            ] as const
          ).map(([label, value, tone]) => (
            <div key={label} data-tone={tone}>
              <dt className="muted">{label}</dt>
              <dd className="stat-value">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {due ? (
        <div className="followup-banner">
          <div className="grow">
            <div style={{ fontWeight: 600 }}>{copy.tracker.followupBanner(due.company.name)}</div>
            <div className="followup-banner-body">{copy.tracker.followupBannerBody}</div>
          </div>
          <Link href={`/requests/${due.id}`} className={`${buttonClass('primary')} button-ink`}>
            {copy.tracker.followupBannerAction}
          </Link>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="segmented" role="group" aria-label={copy.tracker.filterLabel}>
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {`${copy.tracker.filters[f]} ${items.filter((r) => matches(r, f)).length}`}
            </button>
          ))}
        </div>
      ) : null}

      <Card>
        {list.isPending ? (
          <div role="status" className="stack">
            <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
            <Skeleton height={40} />
            <Skeleton height={40} />
          </div>
        ) : list.isError ? (
          <ErrorNotice error={list.error} onRetry={() => void list.refetch()} />
        ) : items.length === 0 ? (
          <>
            <p className="muted">{copy.requests.listEmpty}</p>
            <Link href="/overview" className={buttonClass('secondary')}>
              {copy.requests.toOverview}
            </Link>
          </>
        ) : shown.length === 0 ? (
          <p className="muted">{copy.tracker.noneMatch}</p>
        ) : (
          <ul className="list">
            {shown.map((r) => (
              <li key={r.id}>
                <div className="row-between">
                  <div className="grow">
                    <Link className="ui-link" href={`/requests/${r.id}`} style={{ fontWeight: 600 }}>
                      {r.company.name}
                    </Link>
                    <div className="muted">{rowNote(r)}</div>
                  </div>
                  <div className="row-status">
                    <StatusChip status={r.status} />
                    <Progress item={r} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {items.length > 0 ? (
        <>
          {/* Each bar says its own step, so the legend is for sighted reading only. */}
          <div className="progress-legend" aria-hidden="true">
            <span>{copy.tracker.progress.sent}</span>
            <span>{copy.tracker.progress.replied}</span>
            <span>{copy.tracker.erased}</span>
          </div>
          <p className="muted">{copy.tracker.erasedNote}</p>
        </>
      ) : null}
    </div>
  );
}
