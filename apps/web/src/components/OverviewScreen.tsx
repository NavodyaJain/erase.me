'use client';

import type { CompanyItem, DraftOutcome } from '@erase/contracts';
import { Alert, Button, buttonClass, Card, ProgressBar, Skeleton, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { copy, plural } from '@/copy/en';
import { CompanyRow } from './CompanyRow';
import { formatDay } from '@/lib/format';
import { useWide } from '@/lib/wide';
import { SAMPLE_OVERVIEW } from '@/sample/data';
import { SampleLabel, useInert } from './SampleScreen';
import { DraftOutcomes } from './DraftOutcomes';
import { ErrorNotice } from './ErrorNotice';
import { isUnsent, needsYou, type NextAction, nextActions, summarise } from '@/lib/tracking';
import { isScanActive, useCompanies, useCreateDrafts, useExcludedCompanies, useInboxes, useKeep, useLatestScan, useNotMine, useRequests } from '@/lib/hooks';
import { Brand } from './Brand';
import { PageHead } from './PageHead';
import { NavIcon, type NavIconName } from './NavIcon';

/** The progress of one inbox's scan, shown only while it runs. Polls through useLatestScan. */
function ScanProgress({ inboxId, email }: { inboxId: string; email: string }) {
  const scan = useLatestScan(inboxId).data;
  if (!scan || !isScanActive(scan.status)) return null;
  return <ProgressBar label={`${copy.connect.scanProgress} ${email}`} value={scan.progressPct} detail={`${copy.connect.scanProgress} ${email} · ${plural(scan.foundCount, 'company', 'companies')} so far`} />;
}

/** One thing to do next, with the way to do it. Choosing companies happens on this screen, so it has no link. */
function NextRow({ action }: { action: NextAction }) {
  const n = copy.overview.next;
  const words = ((): { title: string; body: string; link?: string } => {
    switch (action.kind) {
      case 'reconnect':
        return { title: n.reconnect(action.count), body: n.reconnectBody, link: n.reconnectAction };
      case 'drafts':
        return { title: n.drafts(action.count), body: n.draftsBody, link: n.draftsAction };
      case 'followup_drafts':
        return { title: n.followupDrafts(action.count, action.company), body: n.followupDraftsBody, link: n.draftsAction };
      case 'replies':
        return { title: n.replies(action.count, action.company), body: n.repliesBody, link: n.view };
      case 'more_info':
        return { title: n.moreInfo(action.count, action.company), body: n.moreInfoBody, link: n.view };
      case 'followup_due':
        return { title: n.followupDue(action.count, action.company), body: n.followupDueBody, link: n.view };
      case 'connect':
        return { title: n.connect, body: n.connectBody, link: n.connectAction };
      case 'choose':
        return { title: n.choose, body: n.chooseBody };
    }
  })();
  const icon: NavIconName = action.kind === 'reconnect' || action.kind === 'connect' || action.kind === 'replies' || action.kind === 'more_info' ? 'mail' : action.kind === 'choose' ? 'home' : 'send';
  return (
    <li>
      <div className="next-row">
        <span className="next-icon">
          <NavIcon name={icon} />
        </span>
        <div className="grow">
          <div style={{ fontWeight: 600 }}>{words.title}</div>
          <div className="muted">{words.body}</div>
        </div>
        {words.link && action.kind !== 'choose' ? (
          <Link href={action.href} className={buttonClass(action.kind === 'drafts' || action.kind === 'connect' ? 'primary' : 'secondary')}>
            {words.link}
          </Link>
        ) : null}
      </div>
    </li>
  );
}

/** Overview (PRD F3, Home and Desktop boards): the numbers Phase 1 has, what to do next, and the companies. */
export function OverviewScreen() {
  const companies = useCompanies();
  const inboxes = useInboxes();
  const requests = useRequests();
  const keep = useKeep();
  const create = useCreateDrafts();
  const excluded = useExcludedCompanies().data ?? [];
  const notMine = useNotMine();
  const [asking, setAsking] = useState<string | null>(null);
  const [moved, setMoved] = useState('');
  const inert = useInert();
  const wide = useWide();
  const notMineLink = useRef<HTMLAnchorElement>(null);
  // Set when a company has just been marked. Its row goes, so focus moves to where it now is, once that is on screen.
  const focusNotMine = useRef(false);
  useEffect(() => {
    if (!focusNotMine.current || !notMineLink.current || excluded.length === 0 || asking !== null) return;
    focusNotMine.current = false;
    notMineLink.current.focus();
  }, [excluded.length, asking]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [outcomes, setOutcomes] = useState<DraftOutcome[] | null>(null);

  const list: CompanyItem[] = companies.data ?? [];
  const live = (inboxes.data ?? []).filter((i) => i.status !== 'disconnected');
  // Everything ever sent counts, whatever happened since: a reply does not make a request unsent.
  const summary = summarise(requests.data ?? []);
  const scanning = live.map((i) => i.id);

  const chosen = [...selected].filter((id) => list.some((c) => c.id === id && !c.kept && !c.mustKeep && c.openRequest === null));

  function toggle(id: string, next: boolean) {
    setSelected((cur) => {
      const copyOf = new Set(cur);
      if (next) copyOf.add(id);
      else copyOf.delete(id);
      return copyOf;
    });
  }

  function draft(ids: string[]) {
    create.mutate(ids, {
      onSuccess: (results) => {
        setOutcomes(results);
        setSelected((cur) => new Set([...cur].filter((id) => !ids.includes(id))));
      },
    });
  }

  function markNotMine(id: string, name: string) {
    notMine.mutate(
      { id, name, notMine: true },
      {
        onSuccess: () => {
          setAsking(null);
          setMoved(copy.overview.notMine.moved(name));
          focusNotMine.current = true;
        },
      },
    );
  }

  const loading = companies.isPending || inboxes.isPending;
  // Ranked once everything is known, so the list does not reshuffle while it loads.
  // The actions need the inboxes and the requests; a failed company list is said where the list is.
  const failed = inboxes.isError || requests.isError;
  const actions = loading || requests.isPending || failed ? [] : nextActions({ inboxes: inboxes.data ?? [], requests: requests.data ?? [], companies: list.length });

  const o = copy.overview;
  const known = !loading && !companies.isError;
  const unsent = (requests.data ?? []).filter((r) => isUnsent(r.status)).length;
  const needYou = (requests.data ?? []).filter(needsYou).length;
  const updated = live.map((i) => i.lastScanAt).filter((x): x is string => x !== null).sort().at(-1);
  const found = [live.length ? o.foundAcross(live.length) : null, updated ? o.updated(formatDay(updated)) : null].filter(Boolean).join(' · ') || o.sub;
  const share = (n: number) => (summary.sent ? `${Math.round((n / summary.sent) * 100)}%` : '0%');
  const [moneySample, aadhaarSample, aliasSample] = SAMPLE_OVERVIEW.actions;

  const sampleRow = (a: (typeof SAMPLE_OVERVIEW.actions)[number] | undefined, href: string | null) =>
    a ? (
      <li>
        <div className="next-row">
          <span className="next-icon">
            <svg className="app-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={a.d} />
            </svg>
          </span>
          <div className="grow">
            <div className="next-title">{a.title}</div>
            <div className="next-sub">
              {a.sub} <SampleLabel />
            </div>
          </div>
          {href ? (
            <Link href={href} className="next-cta" aria-label={a.title}>
              {a.cta}
            </Link>
          ) : (
            <button type="button" className="next-cta" aria-label={a.title} onClick={inert.say}>
              {a.cta}
            </button>
          )}
        </div>
      </li>
    ) : null;

  return (
    <div className="page overview-page">
      <div className="phone-brand-row">
        <Brand />
        {/* The way to the inboxes and, from there, to "Your data": always shown. */}
        <Link href="/connect" className="inbox-pill" data-attention={!live.length || live.some((i) => i.status === 'error')}>
          {plural(live.length, 'inbox', 'inboxes')}
        </Link>
      </div>

      <PageHead
        title={wide || !known ? o.title : o.headline(list.length)}
        sub={found}
        actions={
          unsent ? (
            <Link href="/requests/review" className={buttonClass('primary')}>
              {o.reviewDrafts(unsent)}
            </Link>
          ) : null
        }
      />

      {/* Four figures in the order of the boards. Money and Risk are not built: their numbers are sample data and say so. */}
      <div className="figures" aria-label={o.title}>
        <div className="figure" role="group" aria-label={o.cards.companies}>
          <a className="figure-label" href="#companies">
            {o.cards.companies}
          </a>
          <span className="figure-value">{known ? list.length : '–'}</span>
          <span className="figure-note">{o.cards.companiesNote}</span>
        </div>
        <Link className="figure" href="/money" aria-label={o.cards.money}>
          <span className="figure-label">{o.cards.money}</span>
          <span className="figure-value">{SAMPLE_OVERVIEW.money.num}</span>
          <span className="figure-note">{SAMPLE_OVERVIEW.money.sub}</span>
          <SampleLabel />
        </Link>
        <Link className="figure" href="/exposure" aria-label={o.cards.risk}>
          <span className="figure-label">{o.cards.risk}</span>
          <span className="figure-value" data-tone="bad">
            {SAMPLE_OVERVIEW.risk.num}
          </span>
          <span className="figure-note">{SAMPLE_OVERVIEW.risk.sub}</span>
          <SampleLabel />
        </Link>
        <div className="figure" role="group" aria-label={o.cards.control}>
          <Link className="figure-label" href="/requests">
            {o.cards.control}
          </Link>
          <span className="figure-value" data-tone="good">
            {requests.isPending || requests.isError ? '–' : summary.reportedErased}
          </span>
          <span className="figure-note">{o.cards.controlNote(summary.sent)}</span>
          <span className="figure-bar" aria-hidden="true">
            <span style={{ width: share(summary.reportedErased) }} />
          </span>
        </div>
      </div>

      {scanning.length ? (
        <div className="stack">
          {live.map((i) => (
            <ScanProgress key={i.id} inboxId={i.id} email={i.email} />
          ))}
        </div>
      ) : null}

      <div className="overview-grid">
        <div className="overview-main">
          {/* The count sits on the title line, as on the boards. It counts what is real, not the sample rows. */}
          <div className="next-card">
            <Card title={o.next.title}>
              {actions.length ? <p className="muted next-count">{o.next.count(actions.length)}</p> : null}
              <ul className="list">
                {sampleRow(moneySample, null)}
                {sampleRow(aadhaarSample, '/exposure')}
                {actions.map((a) => (
                  <NextRow key={a.kind} action={a} />
                ))}
                {failed ? (
                  <li>
                    <ErrorNotice
                      title={o.loadFailed}
                      error={inboxes.error ?? requests.error}
                      onRetry={() => {
                        void inboxes.refetch();
                        void requests.refetch();
                      }}
                    />
                  </li>
                ) : null}
                {!loading && !requests.isPending && !failed && actions.length === 0 ? (
                  <li>
                    <div className="muted">{o.next.allClear}</div>
                  </li>
                ) : null}
                {sampleRow(aliasSample, '/aliases')}
              </ul>
            </Card>
          </div>

          {summary.sent > 0 ? (
            <Link href="/requests" className="sent-card only-phone">
              <span className="sent-card-top">
                <span>
                  <span className="next-title">{o.sentCard.title(summary.sent)}</span>
                  <span className="next-sub">{o.sentCard.detail(summary.reportedErased, needYou, summary.waiting)}</span>
                </span>
                <span className="card-link">{o.sentCard.open}</span>
              </span>
              <span className="split-bar" aria-hidden="true">
                <span data-tone="good" style={{ width: share(summary.reportedErased) }} />
                <span data-tone="accent" style={{ width: share(summary.replied) }} />
                <span data-tone="warn" style={{ width: share(summary.waiting) }} />
              </span>
            </Link>
          ) : null}

          <div className="sample-card only-desktop">
            <div className="sample-card-head">
              <h2>{o.panels.subscriptions}</h2>
              <SampleLabel />
              <Link href="/money" className="card-link">
                {o.panels.seeAll}
              </Link>
            </div>
            <table className="subs-table">
              <thead>
                <tr>
                  <th>{o.panels.service}</th>
                  <th>{o.panels.renews}</th>
                  <th>{o.panels.status}</th>
                  <th>{o.panels.amount}</th>
                  <th>
                    <VisuallyHidden>{o.panels.cancel}</VisuallyHidden>
                  </th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_OVERVIEW.subscriptions.map((s) => (
                  <tr key={s.name}>
                    <td>
                      <span className="letter" aria-hidden="true">
                        {s.initial}
                      </span>
                      {s.name}
                    </td>
                    <td>{s.renews}</td>
                    <td>
                      <span className="dot-chip" style={{ color: s.fg, background: s.bg }}>
                        {s.status}
                      </span>
                    </td>
                    <td>{s.price}</td>
                    <td>
                      <button type="button" className="card-link" aria-label={`${o.panels.cancel} ${s.name}`} onClick={inert.say}>
                        {o.panels.cancel}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overview-side only-desktop">
          <div className="sample-card">
            <div className="sample-card-head">
              <h2>{o.panels.kyc}</h2>
              <SampleLabel />
              <Link href="/exposure" className="card-link" aria-label={`${o.panels.open}: ${o.panels.kyc}`}>
                {o.panels.open}
              </Link>
            </div>
            {SAMPLE_OVERVIEW.documents.map((x) => (
              <div key={x.label} className="doc-bar">
                <span>
                  <b>{x.label}</b>
                  <span>{o.panels.companiesCount(x.count)}</span>
                </span>
                <span className="figure-bar">
                  <span style={{ width: x.pct, background: x.color }} />
                </span>
              </div>
            ))}
          </div>
          <div className="sample-card">
            <div className="sample-card-head">
              <h2>{copy.requests.title}</h2>
              <Link href="/requests" className="card-link" aria-label={`${o.panels.open}: ${copy.requests.title}`}>
                {o.panels.open}
              </Link>
            </div>
            <span className="split-bar" aria-hidden="true">
              <span data-tone="good" style={{ width: share(summary.reportedErased) }} />
              <span data-tone="accent" style={{ width: share(summary.replied) }} />
              <span data-tone="warn" style={{ width: share(summary.waiting) }} />
            </span>
            <dl className="split-legend">
              {(
                [
                  ['good', copy.tracker.erased, summary.reportedErased],
                  ['accent', o.panels.repliedNeedsYou, summary.replied],
                  ['warn', copy.tracker.waiting, summary.waiting],
                ] as const
              ).map(([tone, label, n]) => (
                <div key={label} data-tone={tone}>
                  <dt>{label}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {outcomes ? <DraftOutcomes outcomes={outcomes} companies={list} onDismiss={() => setOutcomes(null)} /> : null}
      {create.isError ? <ErrorNotice error={create.error} /> : null}
      {keep.isError ? <Alert tone="warn">{o.company.keepFailed}</Alert> : null}

      <div id="companies" />
      <Card title={known ? `${o.list.title} · ${list.length}` : o.list.title}>
        <p className="muted list-note">{o.list.note}</p>
        {loading ? (
          <div role="status" className="stack">
            <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
            <Skeleton height={56} />
            <Skeleton height={56} />
            <Skeleton height={56} />
          </div>
        ) : companies.isError ? (
          <ErrorNotice title={o.loadFailed} error={companies.error} onRetry={() => void companies.refetch()} />
        ) : list.length === 0 ? (
          <p className="muted">{live.length ? o.list.emptyScanned : o.list.empty}</p>
        ) : (
          <ul className="list">
            {list.map((c) => (
              <CompanyRow
                key={c.id}
                company={c}
                selected={selected.has(c.id)}
                onSelect={toggle}
                onKeep={(id, kept) => keep.mutate({ id, kept })}
                keepBusy={keep.isPending && keep.variables?.id === c.id}
                onDraft={(id) => draft([id])}
                draftBusy={create.isPending}
                notMine={{
                  asking: asking === c.id,
                  busy: notMine.isPending && notMine.variables?.id === c.id,
                  error: notMine.isError && notMine.variables?.id === c.id ? notMine.error : null,
                  onAsk: () => {
                    notMine.reset();
                    setAsking(c.id);
                  },
                  onConfirm: () => markNotMine(c.id, c.company),
                  onCancel: () => setAsking(null),
                }}
              />
            ))}
          </ul>
        )}
        <p role="status" className={moved ? 'muted company-meta' : 'sr-status'}>
          {moved}
        </p>
        {excluded.length ? (
          <Link ref={notMineLink} href="/overview/not-mine" className="row-link">
            {copy.overview.notMine.listLink(excluded.length)}
          </Link>
        ) : null}
      </Card>

      {chosen.length > 0 ? (
        <div className="action-bar" role="region" aria-label={copy.overview.draft.action(chosen.length)}>
          <span className="muted">{copy.overview.draft.note}</span>
          <Button variant="primary" loading={create.isPending} onClick={() => draft(chosen)}>
            {create.isPending ? copy.overview.draft.working : copy.overview.draft.action(chosen.length)}
          </Button>
        </div>
      ) : null}
      {inert.toast}
    </div>
  );
}
