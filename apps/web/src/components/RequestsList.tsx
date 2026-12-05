'use client';

import type { RequestListItem } from '@erase/contracts';
import { buttonClass, Chip, Skeleton, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useState } from 'react';
import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';
import { useRequest, useRequests } from '@/lib/hooks';
import { NavIcon } from './NavIcon';
import { useInert } from './SampleScreen';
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
  if (r.possibleReply) return copy.form.nextPossible(r.company.name);
  if (r.followup.state === 'drafted' || r.followup.state === 'approved') return copy.tracker.rowFollowupDraft;
  if (r.reminderDue) return copy.form.reminderTitle;
  if (r.followup.canCreate) return copy.tracker.rowFollowupDue;
  if (isUnsent(r.status)) return copy.tracker.notSentYet;
  if (r.status === 'reply_received') return copy.tracker.replyReceived;
  const when = r.sentAt ? (r.channel === 'web_form' ? copy.requests.submittedOn : copy.requests.sentOn)(formatDay(r.sentAt)) : formatDay(r.createdAt);
  if (r.status.startsWith('replied_')) return `${copy.tracker.reportedByYou} · ${when}`;
  const waiting = r.status === 'sent' || r.status === 'no_reply';
  if (waiting && r.replies.automaticCount > 0 && r.replies.count === 0) return `${when} · ${copy.tracker.rowAutomatic}`;
  const due = replyDueDate({ status: r.status, replyCount: r.replies.count, followupState: r.followup.state, dueAt: r.dueAt });
  return due ? `${when} · ${copy.tracker.rowDue(formatDay(due))}` : when;
}

/** The board's short word for where a request is; anything else keeps its full status. */
function RowStatus({ status, channel }: { status: RequestListItem['status']; channel: RequestListItem['channel'] }) {
  if (channel === 'web_form' && (status === 'sent' || status === 'no_reply')) return <Chip tone="warn">{copy.form.status}</Chip>;
  if (status === 'sent' || status === 'no_reply') return <Chip tone="warn">{copy.tracker.chip.waiting}</Chip>;
  if (status === 'reply_received') return <Chip tone="info">{copy.tracker.chip.replied}</Chip>;
  if (status === 'replied_deleted') return <Chip tone="good">{copy.tracker.chip.erased}</Chip>;
  return <StatusChip status={status} />;
}

const rowAction = (r: RequestListItem): string =>
  r.followup.canCreate || r.followup.state === 'drafted' || r.followup.state === 'approved'
    ? copy.tracker.actions.followUp
    : r.status === 'reply_received'
      ? copy.tracker.actions.reply
      : isUnsent(r.status)
        ? copy.tracker.actions.review
        : copy.tracker.actions.open;

/** The draft waiting next, beside the table on a wide screen. Approving happens on its own page, after reading it. */
function DraftPanel({ id }: { id: string }) {
  const view = useRequest(id).data;
  if (!view) return null;
  return (
    <div className="sample-card">
      <div className="sample-card-head">
        <h2>{copy.tracker.draftTo(view.company.name)}</h2>
      </div>
      <p className="draft-to">
        {copy.requests.to}: {view.draft.to}
      </p>
      <p className="draft-excerpt">{view.draft.body}</p>
      <p className="muted draft-note">{copy.tracker.draftNote}</p>
      <div className="draft-actions">
        <Link href="/requests/review" className={buttonClass('primary')}>
          {copy.requests.reviewTitle}
        </Link>
        <Link href={`/requests/${id}`} className={buttonClass('secondary')}>
          {copy.tracker.editDraft}
        </Link>
      </div>
    </div>
  );
}

export function RequestsList() {
  const list = useRequests();
  const inert = useInert();
  const items = list.data ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const shown = items.filter((r) => matches(r, filter));
  const summary = summarise(items);
  const due = items.find((r) => r.followup.canCreate);
  const drafts = items.filter((r) => isUnsent(r.status));
  const sub = items.length > 0 ? copy.tracker.counts(summary.sent, summary.reportedErased) : null;
  const proof = (
    <button type="button" className="outline-wide" onClick={inert.say}>
      <NavIcon name="download" />
      {copy.tracker.proofPack}
    </button>
  );
  return (
    <div className="page requests-page">
      <Link href="/registry" className="card-link requests-registry only-phone">
        {copy.tracker.howCompaniesRespond}
      </Link>
      <PageHead
        title={copy.requests.title}
        sub={sub}
        actions={
          drafts.length ? (
            <Link href="/requests/review" className={buttonClass('primary')}>
              {copy.overview.reviewDrafts(drafts.length)}
            </Link>
          ) : null
        }
      />
      {items.length > 0 ? (
        <dl className="summary-strip only-phone" aria-label={copy.tracker.summaryLabel}>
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

      <div className="requests-grid">
        <div className="requests-main">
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
            <div className="segmented only-desktop" role="group" aria-label={copy.tracker.filterLabel}>
              {FILTERS.map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {`${copy.tracker.filters[f]} ${items.filter((r) => matches(r, f)).length}`}
                </button>
              ))}
            </div>
          ) : null}

          <div className="request-rows">
            {list.isPending ? (
              <div role="status" className="stack rows-pad">
                <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
                <Skeleton height={40} />
                <Skeleton height={40} />
              </div>
            ) : list.isError ? (
              <div className="rows-pad">
                <ErrorNotice error={list.error} onRetry={() => void list.refetch()} />
              </div>
            ) : items.length === 0 ? (
              <div className="stack rows-pad">
                <p className="muted">{copy.requests.listEmpty}</p>
                <Link href="/overview" className={buttonClass('secondary')}>
                  {copy.requests.toOverview}
                </Link>
              </div>
            ) : shown.length === 0 ? (
              <p className="muted rows-pad">{copy.tracker.noneMatch}</p>
            ) : (
              <>
                <div className="request-head only-desktop" aria-hidden="true">
                  <span>{copy.tracker.columns.company}</span>
                  <span>{copy.tracker.columns.latest}</span>
                  <span>{copy.tracker.columns.progress}</span>
                  <span>{copy.tracker.columns.status}</span>
                  <span />
                </div>
                <ul>
                  {shown.map((r) => (
                    <li key={r.id} className="request-row">
                      <span className="letter" aria-hidden="true">
                        {r.company.name.charAt(0).toUpperCase()}
                      </span>
                      <Link id={`name-${r.id}`} className="request-name" href={`/requests/${r.id}`}>
                        {r.company.name}
                      </Link>
                      <span className="request-latest">
                        <span>{rowNote(r)}</span>
                        <span className="request-contact">{r.contactFound ? copy.overview.company.contactFound : copy.overview.company.noContact}</span>
                      </span>
                      <span className="request-progress">
                        <Progress item={r} />
                      </span>
                      <span className="request-chip">
                        <RowStatus status={r.status} channel={r.channel} />
                      </span>
                      <Link className="request-action only-desktop" href={isUnsent(r.status) ? '/requests/review' : `/requests/${r.id}`} aria-describedby={`name-${r.id}`}>
                        {rowAction(r)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {items.length > 0 ? (
            <>
              {/* Each bar says its own step, so the legend is for sighted reading only. */}
              <div className="progress-legend" aria-hidden="true">
                <span>{copy.tracker.progress.sent}</span>
                <span>{copy.tracker.progress.replied}</span>
                <span>{copy.tracker.erased}</span>
              </div>
              <p className="muted erased-note">{copy.tracker.erasedNote}</p>
              <div className="only-phone">{proof}</div>
            </>
          ) : null}
        </div>
        {items.length > 0 ? (
          <div className="requests-side only-desktop">
            {drafts[0] ? <DraftPanel id={drafts[0].id} /> : null}
            {proof}
          </div>
        ) : null}
      </div>
      {inert.toast}
    </div>
  );
}
