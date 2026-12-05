'use client';

import type { RequestView } from '@erase/contracts';
import { Alert, Button, Card, Skeleton } from '@erase/ui';
import Link from 'next/link';
import { useState } from 'react';
import { copy } from '@/copy/en';
import { formatDay } from '@/lib/format';
import { useAnswerPossibleReply, useMarkSubmitted, useRequest } from '@/lib/hooks';
import { ErrorNotice } from './ErrorNotice';
import { DraftText } from './RequestParts';

/** After a form is submitted: a message that may be a reply, for the person to confirm, and the 30-day reminder. */
export function FormTracking({ id, view }: { id: string; view: RequestView }) {
  const answer = useAnswerPossibleReply(id);
  const f = copy.form;
  const possible = view.possibleReply;
  return (
    <>
      {possible ? (
        <Card title={f.possibleTitle(view.company.name)}>
          <div className="stack">
            <p>{f.possibleBody(formatDay(possible.receivedAt), possible.senderDomain ?? view.company.name)}</p>
            <Button variant="primary" block loading={answer.isPending} onClick={() => answer.mutate(true)}>
              {f.yes}
            </Button>
            <Button variant="secondary" block disabled={answer.isPending} onClick={() => answer.mutate(false)}>
              {f.no}
            </Button>
            {answer.isError ? <ErrorNotice error={answer.error} /> : null}
          </div>
        </Card>
      ) : null}
      {view.reminderDue ? (
        <Alert tone="warn" title={f.reminderTitle}>
          {f.reminderBody(view.company.name)}
        </Alert>
      ) : null}
    </>
  );
}

/**
 * "I submitted this" on a form-only company's screen. The draft is shown above the button, and what is recorded is that
 * exact version, as on the request page.
 */
export function FormSubmit({ requestId }: { requestId: string }) {
  const query = useRequest(requestId);
  const submitted = useMarkSubmitted(requestId);
  // The version on screen when the person first saw it: recording never uses a newer one.
  const [seen, setSeen] = useState<string | null>(null);
  const view = query.data;
  if (query.isError) return <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />;
  if (!view) return <Skeleton height={80} />;
  if (seen === null) setSeen(view.draft.hash);
  const f = copy.form;
  if (view.request.channel === 'web_form' && view.request.sentAt) {
    return (
      <Card title={f.status}>
        <p>{f.submittedOn(formatDay(view.request.sentAt))}</p>
        <Link className="row-link" href={`/requests/${requestId}`}>
          {copy.contact.openRequest}
        </Link>
      </Card>
    );
  }
  const changed = seen !== null && seen !== view.draft.hash;
  return (
    <Card title={f.onContactTitle}>
      <div className="stack">
        <p className="muted">{f.onContactBody}</p>
        <DraftText view={view} />
        {changed ? <p>{copy.requests.submitChanged}</p> : null}
        {view.canMarkSubmitted ? null : <p className="muted">{f.notReady}</p>}
        <Button variant="primary" block loading={submitted.isPending} disabled={!view.canMarkSubmitted || changed} onClick={() => submitted.mutate(view.draft.hash)}>
          {copy.requests.submitAction}
        </Button>
        <Link className="row-link" href={`/requests/${requestId}`}>
          {f.openDraft}
        </Link>
        {submitted.isError ? <ErrorNotice error={submitted.error} /> : null}
      </div>
    </Card>
  );
}
