'use client';

import { isStaleDraft } from '@erase/api-client';
import type { RequestView } from '@erase/contracts';
import { Alert, Button, Card, Skeleton, TextArea, TextField, VisuallyHidden } from '@erase/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { copy } from '@/copy/en';
import { ERROR_MESSAGES } from '@/copy/errors';
import { formatDay } from '@/lib/format';
import { type StepResult, useApproveAndSend, useCloseRequest, useEditDraft, useMarkSubmitted, useRequest } from '@/lib/hooks';
import { canClose, isUnsent } from '@/lib/tracking';
import { ContactSource } from './ContactSource';
import { ErrorNotice } from './ErrorNotice';
import { FollowupPanel } from './FollowupPanel';
import { FormTracking } from './FormTracking';
import { Blockers, DraftText, FakeNotice, RealSendBanner, RealSentNotice, SentDates, UseFormPanel } from './RequestParts';
import { OutcomePanel, RepliesPanel } from './TrackingPanels';
import { PageHead } from './PageHead';

/** One request: read or edit the draft, approve and send it, see what happened, or close it. */
export function RequestDetail({ id }: { id: string }) {
  const query = useRequest(id);
  if (query.isPending) {
    return (
      <div className="page" role="status">
        <VisuallyHidden>{copy.common.loading}</VisuallyHidden>
        <Skeleton height={32} width="50%" />
        <Skeleton height={200} />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="page">
        <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />
        <Link className="ui-link" href="/requests">
          {copy.requests.title}
        </Link>
      </div>
    );
  }
  return <Loaded id={id} view={query.data} />;
}

/** The words for one entry of the history. Some event types mean different things, which their payload says. */
export function eventLabel(e: RequestView['events'][number]): string {
  if (e.type === 'reply_label' && e.payload.to === 'no_reply') return copy.labels.eventNoReply;
  if (e.type === 'reply_received' && e.payload.confirmed === true) return copy.form.yes;
  if (e.type === 'outcome_set') {
    const answer = copy.outcome.options[e.payload.outcome as keyof typeof copy.outcome.options];
    if (answer) return copy.outcome.reported(answer);
  }
  if (e.type === 'submitted' && e.payload.followup !== undefined) return copy.labels.eventFollowupSubmitted;
  if (e.type === 'edited' && e.payload.followup !== undefined) return copy.labels.eventFollowupEdited;
  return copy.labels.event[e.type as keyof typeof copy.labels.event] ?? e.type;
}

function Loaded({ id, view }: { id: string; view: RequestView }) {
  const edit = useEditDraft(id);
  const close = useCloseRequest(id);
  const run = useApproveAndSend();
  const submitted = useMarkSubmitted(id);
  const [subject, setSubject] = useState(view.draft.subject);
  const [body, setBody] = useState(view.draft.body);
  const [result, setResult] = useState<StepResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  // The hash of the version the person is looking at. Approval always uses this, never a newer one.
  const [seenHash, setSeenHash] = useState(view.draft.hash);
  // The version this person saved. Only that one counts as "just saved": any later version came from somewhere else.
  const [savedHash, setSavedHash] = useState<string | null>(null);

  const editable = isUnsent(view.request.status);
  const sentByFake = view.events.some((e) => e.payload?.delivery === 'fake');
  const sentByReal = view.events.some((e) => e.payload?.delivery === 'real');
  // For a web form the form itself is the way to send, so that blocker is not shown as something wrong.
  const blockers = view.useForm ? view.blockers.filter((b) => b.code !== 'use_form') : view.blockers;
  const dirty = subject !== view.draft.subject || body !== view.draft.body;

  // When the server's draft changes (after saving or a refresh), show the new text. Approval stays locked until it is read.
  useEffect(() => {
    setSubject(view.draft.subject);
    setBody(view.draft.body);
  }, [view.draft.hash, view.draft.subject, view.draft.body]);

  const unread = seenHash !== view.draft.hash;
  const justSaved = savedHash === view.draft.hash;
  const changedElsewhere = unread && !justSaved;

  function save() {
    setSavedHash(null);
    edit.mutate({ baseHash: view.draft.hash, subject, body }, { onSuccess: (saved) => setSavedHash(saved.draft.hash) });
  }

  async function approveAndSend() {
    setBusy(true);
    const r = await run(id, { viewedHash: seenHash, alreadyApproved: view.request.status === 'approved' && view.approved && seenHash === view.draft.hash });
    setResult(r);
    setBusy(false);
  }

  // A draft that goes by email is approved here; a web form is submitted by the person.
  const canEmail = editable && !view.useForm;
  const closeControl = canClose(view.request.status) ? (
    <>
      {confirmClose ? (
        <Alert tone="warn" title={copy.requests.markClosed}>
          <p>{editable ? copy.requests.closeBody : copy.requests.closeTrackedBody}</p>
          <div className="row" style={{ marginTop: 'var(--space-2)' }}>
            <Button variant="primary" loading={close.isPending} onClick={() => close.mutate(undefined, { onSuccess: () => setConfirmClose(false) })}>
              {copy.requests.closeConfirm}
            </Button>
            <Button variant="secondary" onClick={() => setConfirmClose(false)}>
              {copy.common.cancel}
            </Button>
          </div>
        </Alert>
      ) : canEmail ? (
        <button type="button" className="link-button" onClick={() => setConfirmClose(true)}>
          {copy.requests.markClosed}
        </button>
      ) : (
        <Button variant="secondary" block onClick={() => setConfirmClose(true)}>
          {copy.requests.markClosed}
        </Button>
      )}
      {close.isError ? <ErrorNotice error={close.error} /> : null}
    </>
  ) : null;

  const answerPanels = [<RepliesPanel key="replies" view={view} />, <OutcomePanel key="outcome" id={id} view={view} />];
  if (view.outcome?.setByUser) answerPanels.reverse();

  return (
    <div className="page board-buttons">
      <PageHead
        title={view.company.name}
        before={
          <nav className="row" aria-label={copy.requests.pageLinks}>
            <Link className="ui-link" href="/requests">
              {copy.requests.backToList}
            </Link>
            {editable ? (
              <Link className="ui-link" href="/requests/review">
                {copy.requests.reviewTitle}
              </Link>
            ) : null}
          </nav>
        }
      >
        {/* The status in words, then the dates, as one line under the name. */}
        <p className="muted request-status">
          {/* A request that is simply sent needs no label of its own: the dates begin with "Sent". */}
          {view.request.status === 'sent' && view.request.sentAt ? null : (
            <span>
              {view.request.channel === 'web_form' && (view.request.status === 'sent' || view.request.status === 'no_reply')
                ? copy.form.status
                : ((copy.labels.requestStatus as Record<string, string>)[view.request.status] ?? view.request.status)}
            </span>
          )}
          <SentDates view={view} />
        </p>
      </PageHead>

      {/* Outside the approve card, which goes away once the request is sent. */}
      {result?.state === 'sent' ? (
        <>
          <Alert tone="good">{copy.requests.resultSent}</Alert>
          {/* The history shows the test-send notice below; this covers the moment before it does. */}
          {result.delivery === 'fake' && !sentByFake ? <FakeNotice /> : null}
          {result.delivery === 'real' && !sentByReal ? <RealSentNotice /> : null}
        </>
      ) : null}

      {view.useForm && editable ? <UseFormPanel view={view} /> : null}
      {editable && !view.useForm && view.sendMode === 'real' ? <RealSendBanner /> : null}
      {editable ? <Blockers blockers={blockers} /> : null}

      {/* Once the person has reported an answer it leads; until then what was found comes first. The keys keep each panel's
          own state (such as "Saved as your report") when they change places. */}
      <FormTracking id={id} view={view} />
      {view.canSetOutcome ? answerPanels : null}
      <FollowupPanel id={id} view={view} />

      <div className={canEmail ? 'request-draft' : 'page'}>
        <Card title={copy.requests.detailsTitle}>
          {editable ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <p className="muted">{copy.requests.editHint}</p>
              <div>
                <div className="muted">{view.useForm ? copy.requests.useFormTitle : copy.requests.to}</div>
                <div style={{ overflowWrap: 'anywhere' }}>{view.draft.to}</div>
              </div>
              <ContactSource {...view.contact} />
              <TextField label={copy.requests.subject} value={subject} onChange={(e) => setSubject(e.target.value)} />
              <TextArea label={copy.requests.message} rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
              <div className="row">
                <Button type="submit" variant="secondary" loading={edit.isPending} disabled={!dirty}>
                  {copy.requests.save}
                </Button>
              </div>
              {edit.isError ? (
                isStaleDraft(edit.error) ? (
                  <Alert tone="warn" title={copy.requests.staleTitle}>
                    {ERROR_MESSAGES.draft_changed}
                  </Alert>
                ) : (
                  <ErrorNotice error={edit.error} />
                )
              ) : null}
              {justSaved && !dirty ? <Alert tone="good">{copy.requests.saved}</Alert> : null}
            </form>
          ) : (
            <DraftText view={view} />
          )}
        </Card>
        {canEmail ? (
          <div className="stack">
            {changedElsewhere ? (
              <Alert tone="warn" title={copy.requests.staleTitle}>
                {copy.requests.changedSince}{' '}
                <Button variant="secondary" onClick={() => setSeenHash(view.draft.hash)}>
                  {copy.requests.open}
                </Button>
              </Alert>
            ) : null}
            <Card>
              <div className="stack">
                <p className="muted">
                  {view.blockers.length > 0
                    ? copy.requests.approveHintBlocked
                    : dirty
                      ? copy.requests.approveHintUnsaved
                      : unread
                        ? copy.requests.approveHintUnread
                        : copy.requests.approveHintReady}
                </p>
                <div className="row">
                  <Button
                    variant="primary"
                    loading={busy}
                    disabled={busy || dirty || unread || view.blockers.length > 0}
                    onClick={() => void approveAndSend()}
                  >
                    {busy ? copy.requests.working : copy.requests.sendConfirm}
                  </Button>
                </div>
                {unread && justSaved ? (
                  <Button variant="secondary" onClick={() => setSeenHash(view.draft.hash)}>
                    {copy.requests.open}
                  </Button>
                ) : null}
                {result?.state === 'stale' ? (
                  <Alert tone="warn" title={copy.requests.staleTitle}>
                    {ERROR_MESSAGES.draft_changed}
                  </Alert>
                ) : result?.state === 'error' ? (
                  <ErrorNotice error={result.error} onRetry={() => void approveAndSend()} />
                ) : null}
                {closeControl}
              </div>
            </Card>
          </div>
        ) : changedElsewhere ? (
          <Alert tone="warn" title={copy.requests.staleTitle}>
            {copy.requests.changedSince}{' '}
            <Button variant="secondary" onClick={() => setSeenHash(view.draft.hash)}>
              {copy.requests.open}
            </Button>
          </Alert>
        ) : null}
      </div>

      {editable && view.useForm ? (
        <Card title={copy.requests.submitTitle}>
          <div className="stack">
            <p className="muted">{copy.requests.submitHelp}</p>
            {unread ? <p>{copy.requests.submitChanged}</p> : null}
            <div className="row">
              {unread ? (
                <Button variant="secondary" onClick={() => setSeenHash(view.draft.hash)}>
                  {copy.requests.open}
                </Button>
              ) : null}
              <Button variant="primary" loading={submitted.isPending} disabled={dirty || unread || !view.canMarkSubmitted} onClick={() => submitted.mutate(seenHash)}>
                {copy.requests.submitAction}
              </Button>
            </div>
            {submitted.isError ? <ErrorNotice error={submitted.error} /> : null}
          </div>
        </Card>
      ) : null}

      {sentByFake ? <FakeNotice /> : null}
      {sentByReal ? <RealSentNotice /> : null}

      {canEmail ? null : closeControl}
      {view.request.status === 'closed' ? <Alert tone="info">{copy.requests.closed}</Alert> : null}

      <Card title={copy.requests.activity}>
        <ol className="list" style={{ listStyle: 'none', padding: 0 }}>
          {view.events.map((e) => (
            <li key={`${e.type}-${e.at}`}>
              <span style={{ fontWeight: 600 }}>{eventLabel(e)}</span>
              <span className="muted"> · {formatDay(e.at)}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
