'use client';

import { Alert, Button, Card, Chip, Skeleton, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useState } from 'react';
import type { DraftOutcome } from '@erase/contracts';
import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';
import { useCompanies, useCreateDrafts, useKeep, useNotMine } from '@/lib/hooks';
import { DraftOutcomes } from './DraftOutcomes';
import { ErrorNotice } from './ErrorNotice';
import { FormSubmit } from './FormTracking';
import { PageHead } from './PageHead';

/** One company and its contact, as the contact boards draw it, from the real list. */
export function CompanyScreen({ id }: { id: string }) {
  const companies = useCompanies();
  const create = useCreateDrafts();
  const keep = useKeep();
  const notMine = useNotMine();
  const [outcomes, setOutcomes] = useState<DraftOutcome[] | null>(null);
  const c = copy.contact;
  const company = companies.data?.find((x) => x.id === id);
  const back = (
    <Link href="/overview" className="back-link ui-link">
      <span aria-hidden="true">‹</span> {c.back}
    </Link>
  );

  if (!company) {
    return (
      <div className="page">
        {back}
        {companies.isPending ? (
          <div role="status">
            <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
            <Skeleton height={160} />
          </div>
        ) : companies.isError ? (
          <ErrorNotice error={companies.error} onRetry={() => void companies.refetch()} />
        ) : (
          <p className="muted">{notMine.isSuccess ? copy.overview.notMine.moved(notMine.variables.name) : c.missing}</p>
        )}
      </div>
    );
  }

  const contact = company.contact;
  const askable = !company.mustKeep && !company.kept && company.openRequest === null;
  return (
    <div className="page">
      <PageHead title={company.company} sub={c.holds[company.confidence]} before={back} />
      {company.mustKeep ? <Alert tone="warn">{copy.overview.company.mustKeep(company.company)}</Alert> : null}
      {contact ? (
        <Card title={c.title}>
          <div className="stack">
            <div className="chips">
              <Chip tone={contact.reviewed ? 'good' : 'warn'}>{contact.reviewed ? c.verified : c.unreviewed}</Chip>
            </div>
            <div>
              <div className="muted">{contact.channel === 'email' ? c.to : c.page}</div>
              <div style={{ overflowWrap: 'anywhere' }}>
                {contact.channel === 'email' ? (
                  contact.email
                ) : (
                  <a className="ui-link" href={contact.formUrl ?? contact.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {contact.formUrl ?? contact.sourceUrl}
                  </a>
                )}
              </div>
              {contact.channel === 'web_form' ? <div className="muted">{copy.requests.useFormBody}</div> : null}
            </div>
            <div>
              <div className="muted">{contact.reviewed ? c.checkedOn : c.foundLabel}</div>
              <div>{formatDay(`${contact.foundOn}T00:00:00Z`)}</div>
              {!contact.reviewed ? <div className="muted">{c.unreviewedNote}</div> : contact.dueForCheck ? <div className="muted">{c.dueForCheck}</div> : null}
            </div>
            <div className="company-links">
              <a className="row-link" href={contact.sourceUrl} target="_blank" rel="noopener noreferrer">
                {c.sourcePage}
              </a>
              {/* Reporting is not built (roadmap 3A.8): the link shows its sample screen. */}
              <Link className="row-link" href="/contacts/stale">
                {c.report}
              </Link>
            </div>
            {company.openRequest ? (
              <Link className="row-link" href={`/requests/${company.openRequest.id}`}>
                {c.openRequest}
              </Link>
            ) : askable ? (
              <Button variant="primary" block loading={create.isPending} onClick={() => create.mutate([id], { onSuccess: setOutcomes })}>
                {c.createDraft}
              </Button>
            ) : null}
          </div>
        </Card>
      ) : (
        <>
          <Alert tone="warn" title={c.noneTitle}>
            {c.noneBody}
          </Alert>
          <Card title={c.whatYouCanDo}>
            <div className="stack">
              {company.selfServeUrl ? (
                <a className="row-link" href={company.selfServeUrl} target="_blank" rel="noopener noreferrer">
                  {c.ownPage(company.company)}
                </a>
              ) : null}
              <p>{c.findIt}</p>
              <p className="muted">{c.later}</p>
            </div>
          </Card>
        </>
      )}
      {contact?.channel === 'web_form' && company.openRequest ? <FormSubmit requestId={company.openRequest.id} /> : null}
      {company.mustKeep ? null : (
        <div className="company-links">
          <button type="button" className="row-link" disabled={keep.isPending} onClick={() => keep.mutate({ id, kept: !company.kept })}>
            {company.kept ? copy.overview.company.unkeepLabel : copy.overview.company.keepLabel}
          </button>
          <button type="button" className="row-link" disabled={notMine.isPending} onClick={() => notMine.mutate({ id, name: company.company, notMine: true })}>
            {copy.overview.notMine.action}
          </button>
        </div>
      )}
      {outcomes ? <DraftOutcomes outcomes={outcomes} companies={companies.data ?? []} onDismiss={() => setOutcomes(null)} /> : null}
      {create.isError ? <ErrorNotice error={create.error} /> : null}
      {notMine.isError ? <ErrorNotice error={notMine.error} /> : null}
    </div>
  );
}
