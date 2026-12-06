'use client';

import type { CompanyItem } from '@erase/contracts';
import { Button, Checkbox, Chip, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { copy } from '@/copy/en';
import { formatMonth } from '@/lib/format';
import { ErrorNotice } from './ErrorNotice';

/** The question asked before a company is marked "not mine", under its row. It takes focus when it opens. */
function NotMineConfirm({ name, busy, error, onConfirm, onCancel }: { name: string; busy: boolean; error: unknown; onConfirm: () => void; onCancel: () => void }) {
  const n = copy.overview.notMine;
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <div className="not-mine-confirm" role="group" aria-label={n.confirmTitle(name)}>
      <h3 ref={title} tabIndex={-1}>
        {n.confirmTitle(name)}
      </h3>
      <p className="muted">{n.confirmBody}</p>
      {error ? <ErrorNotice error={error} /> : null}
      <Button variant="primary" block loading={busy} onClick={onConfirm}>
        {n.confirm}
      </Button>
      <Button variant="secondary" block disabled={busy} onClick={onCancel}>
        {n.cancel}
      </Button>
    </div>
  );
}

/**
 * One detected company, as the company list board draws it: its first letter, name, domain, signs and, under them, what can
 * be done: draft one request, keep it, or say it is not yours. The checkbox drafts several at once. Everything shown is a
 * hint from message headers. A must-keep company gets an explanation and none of those actions. The self-serve link is
 * shown before any request. "Keep this" saves at once and is undone if it fails.
 */
export function CompanyRow({
  company,
  selected,
  onSelect,
  onKeep,
  keepBusy,
  onDraft,
  draftBusy,
  notMine,
}: {
  company: CompanyItem;
  selected: boolean;
  onSelect: (id: string, next: boolean) => void;
  onKeep: (id: string, next: boolean) => void;
  keepBusy: boolean;
  onDraft: (id: string) => void;
  draftBusy: boolean;
  notMine: { asking: boolean; busy: boolean; error: unknown; onAsk: () => void; onConfirm: () => void; onCancel: () => void };
}) {
  const c = copy.overview.company;
  const blocked = company.mustKeep || company.kept || company.openRequest !== null;
  const name = company.company;
  const reason = company.mustKeep ? c.reasonMustKeep : company.kept ? c.reasonKept : null;
  const reasonId = `reason-${company.id}`;
  const status = company.openRequest?.status;
  const opener = useRef<HTMLButtonElement>(null);

  return (
    <li>
      <div className="company-item">
        <Checkbox
          label={<VisuallyHidden>{c.select(name)}</VisuallyHidden>}
          checked={selected && !blocked}
          disabled={blocked}
          {...(reason ? { 'aria-describedby': reasonId, title: reason } : {})}
          onChange={(e) => onSelect(company.id, e.target.checked)}
        />
        {reason ? (
          <VisuallyHidden>
            <span id={reasonId}>{reason}</span>
          </VisuallyHidden>
        ) : null}
        <span className="company-letter" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="company-body">
          <div className="company-name">
            <Link href={`/overview/company/${company.id}`}>{name}</Link>
          </div>
          <div className="muted company-meta">
            {company.domain} · {(copy.labels.category as Record<string, string>)[company.category] ?? copy.labels.category.other} · {c.firstLast(formatMonth(company.firstSeen), formatMonth(company.lastSeen))}
          </div>
          <div className="chips">
            <Chip tone={company.confidence === 'high' ? 'info' : 'neutral'}>{copy.labels.confidence[company.confidence]}</Chip>
            {company.activity ? <Chip tone={company.activity === 'looks_in_use' ? 'good' : 'warn'}>{copy.labels.activity[company.activity]}</Chip> : null}
            {company.newSinceLastScan ? <Chip tone="info">{copy.overview.list.newChip}</Chip> : null}
            {company.mustKeep ? <Chip tone="neutral">{c.mustKeepChip}</Chip> : null}
            {company.mustKeep ? null : <Chip tone={company.contact ? 'good' : 'neutral'}>{company.contact ? c.contactFound : c.noContact}</Chip>}
            {company.kept ? <Chip tone="neutral">{c.keptChip}</Chip> : null}
            {status ? (
              <Chip tone="info">
                {status === 'drafted' || status === 'approved' ? c.draftNotSent : c.openRequest(copy.labels.requestStatus[status as keyof typeof copy.labels.requestStatus] ?? status)}
              </Chip>
            ) : null}
          </div>
          <div className="muted company-meta">
            {copy.labels.confidenceHelp[company.confidence]}
            {company.signals.length ? ` ${company.signals.map((s) => copy.labels.signals[s]).join(', ')}.` : ''}
          </div>
          {company.mustKeep ? <div className="company-meta">{c.mustKeep(name)}</div> : company.kept ? <div className="company-meta">{c.kept}</div> : null}
          {company.selfServeUrl ? (
            <div className="company-meta">
              <a className="row-link" href={company.selfServeUrl} target="_blank" rel="noopener noreferrer">
                {c.selfServe(name)}
              </a>
              <div className="muted">{c.selfServeNote}</div>
            </div>
          ) : null}
          {company.mustKeep && !company.openRequest ? null : (
            <div className="company-links">
              {blocked ? null : (
                <button type="button" className="row-link" disabled={draftBusy} aria-label={`${c.draftOne}: ${name}`} onClick={() => onDraft(company.id)}>
                  {c.draftOne}
                </button>
              )}
              {company.openRequest ? (
                <Link className="row-link" href={`/requests/${company.openRequest.id}`}>
                  {c.openRequestLink}
                </Link>
              ) : null}
              {company.mustKeep ? null : (
                <>
                  <button type="button" className="row-link" disabled={keepBusy} aria-label={`${company.kept ? c.unkeepLabel : c.keepLabel}: ${name}`} onClick={() => onKeep(company.id, !company.kept)}>
                    {company.kept ? c.unkeepLabel : c.keepLabel}
                  </button>
                  <button ref={opener} type="button" className="row-link" aria-label={`${copy.overview.notMine.action}: ${name}`} aria-expanded={notMine.asking} onClick={notMine.onAsk}>
                    {copy.overview.notMine.action}
                  </button>
                </>
              )}
            </div>
          )}
          {notMine.asking ? (
            <NotMineConfirm
              name={name}
              busy={notMine.busy}
              error={notMine.error}
              onConfirm={notMine.onConfirm}
              onCancel={() => {
                notMine.onCancel();
                opener.current?.focus();
              }}
            />
          ) : null}
        </div>
      </div>
    </li>
  );
}
