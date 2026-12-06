'use client';

import { Card, Chip, Skeleton, VisuallyHidden } from '@erase/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';
import { useExcludedCompanies, useNotMine } from '@/lib/hooks';
import { ErrorNotice } from './ErrorNotice';
import { PageHead } from './PageHead';

/** The companies marked "not mine", each with its undo (F2-AC3). */
export function NotMineScreen() {
  const n = copy.overview.notMine;
  const excluded = useExcludedCompanies();
  const change = useNotMine();
  const router = useRouter();
  const [restored, setRestored] = useState('');
  const list = excluded.data ?? [];
  const today = formatDay(new Date().toISOString());

  return (
    <div className="page">
      <PageHead
        title={n.title}
        sub={n.sub}
        before={
          // Back to the page the person came from; with no history to go back to (a link opened on its own), the Overview.
          <button type="button" className="back-link ui-link link-button" onClick={() => (window.history.length > 1 ? router.back() : router.push('/overview'))}>
            <span aria-hidden="true">‹</span> {n.back}
          </button>
        }
      />
      <p role="status" className={restored ? 'muted' : 'sr-status'}>
        {restored}
      </p>
      {change.isError ? <ErrorNotice error={change.error} /> : null}
      {excluded.isPending ? (
        <div role="status" className="stack">
          <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
          <Skeleton height={56} />
          <Skeleton height={56} />
        </div>
      ) : excluded.isError ? (
        <ErrorNotice error={excluded.error} onRetry={() => void excluded.refetch()} />
      ) : (
        <Card title={n.listLink(list.length)}>
          {list.length ? (
            <ul className="list">
              {list.map((c) => {
                const day = formatDay(c.markedAt);
                return (
                  <li key={c.id}>
                    <div className="company-item">
                      <span className="company-letter" aria-hidden="true">
                        {c.company.charAt(0).toUpperCase()}
                      </span>
                      <div className="company-body">
                        <div className="company-name">{c.company}</div>
                        <div className="muted company-meta">
                          {c.domain} · {n.marked(day === today ? n.today : day)}
                        </div>
                        <div className="chips">
                          <Chip tone="neutral">{n.chip}</Chip>
                        </div>
                        <div className="company-links">
                          <button
                            type="button"
                            className="row-link"
                            aria-label={n.undoFor(c.company)}
                            disabled={change.isPending && change.variables?.id === c.id}
                            onClick={() => change.mutate({ id: c.id, name: c.company, notMine: false }, { onSuccess: () => setRestored(n.restored(c.company)) })}
                          >
                            {n.undo}
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">{n.empty}</p>
          )}
          <p className="muted company-meta">{n.note}</p>
        </Card>
      )}
    </div>
  );
}
