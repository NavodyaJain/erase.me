// The "Real send" banner and note (roadmap 1.11, ADR 0020).
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { RequestDetail } from '@/components/RequestDetail';
import { ReviewScreen } from '@/components/ReviewScreen';
import { copy } from '@/copy/en';
import { ERROR_MESSAGES } from '@/copy/errors';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const id = `req_${'1'.padStart(26, '0')}`;
const view = (over: Record<string, unknown> = {}) => ({
  request: { id, status: 'drafted', channel: 'email', createdAt: '2026-11-20T09:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z', sentAt: null, dueAt: null },
  company: { id: 'cmp_1', name: 'Examplo', mustKeep: false, kept: false, selfServeUrl: null },
  contact: { channel: 'email', formUrl: null },
  useForm: false,
  draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request to erase my personal data', body: 'Dear Examplo, please erase my data.', hash: 'hash-1', createdBy: 'template', createdAt: '2026-11-20T09:00:00.000Z' },
  approved: false,
  events: [{ type: 'drafted', actor: 'system', at: '2026-11-20T09:00:00.000Z', payload: {} }],
  canSend: false,
  sendMode: 'test',
  blockers: [],
  replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
  outcome: null,
  canSetOutcome: false,
  possibleReply: null,
  reminderDue: false,
  canMarkSubmitted: false,
  followup: { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] },
  ...over,
});
const listItem = { id, status: 'drafted', company: { name: 'Examplo', mustKeep: false }, createdAt: '2026-11-20T09:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z', sentAt: null, dueAt: null, channel: 'email', contactFound: true, outcome: null, possibleReply: false, reminderDue: false, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false } };
const routes = (v: ReturnType<typeof view>) => ({ 'GET /v1/requests': { body: { requests: [listItem] } }, [`GET /v1/requests/${id}`]: { body: v } });

describe('the "Real send" banner', () => {
  it('shows on Review and send when a send would be real, and is not shown for a test send', async () => {
    const real = renderApp(<ReviewScreen />, routes(view({ sendMode: 'real' })));
    expect(await real.findByText(copy.requests.realSendBody)).toBeTruthy();
    expect(real.getByText(copy.requests.realSendTitle)).toBeTruthy();
    expect((await axe(real.container)).violations).toEqual([]);
    real.unmount();
    renderApp(<ReviewScreen />, routes(view({ sendMode: 'test' })));
    await screen.findByRole('checkbox', { name: copy.requests.choose('Examplo') });
    expect(screen.queryByText(copy.requests.realSendBody)).toBeNull();
  });

  it('shows on the request page too, and not for a web-form company', async () => {
    const real = renderApp(<RequestDetail id={id} />, { [`GET /v1/requests/${id}`]: { body: view({ sendMode: 'real' }) } });
    expect(await real.findByText(copy.requests.realSendBody)).toBeTruthy();
    real.unmount();
    renderApp(<RequestDetail id={id} />, { [`GET /v1/requests/${id}`]: { body: view({ sendMode: 'real', useForm: true, contact: { channel: 'web_form', formUrl: 'https://examplo.example/privacy' } }) } });
    await screen.findAllByText(/Examplo/);
    expect(screen.queryByText(copy.requests.realSendBody)).toBeNull();
  });

  it('says a send was real afterwards, in place of the test-send notice', async () => {
    const sent = { request: { id, status: 'sent', sentAt: '2026-11-22T09:00:00.000Z', dueAt: '2026-12-22T09:00:00.000Z' }, delivery: 'real' };
    renderApp(<ReviewScreen />, {
      ...routes(view({ sendMode: 'real' })),
      [`POST /v1/requests/${id}/approve`]: { body: view({ sendMode: 'real', approved: true, request: { ...view().request, status: 'approved' } }) },
      [`POST /v1/requests/${id}/send`]: { body: sent },
    });
    await userEvent.click(await screen.findByRole('checkbox', { name: copy.requests.choose('Examplo') }));
    await userEvent.click(screen.getByRole('button', { name: copy.requests.open }));
    await userEvent.click(screen.getByRole('button', { name: copy.requests.approveAndSend(1) }));
    expect(await screen.findByText(copy.requests.resultSent)).toBeTruthy();
    expect(screen.getByText(copy.requests.realSentNote)).toBeTruthy();
    expect(screen.queryByText(copy.requests.fakeNotice)).toBeNull();
  });

  it('asks the owner to reconnect Gmail when sending is not allowed, in plain words', async () => {
    renderApp(<RequestDetail id={id} />, {
      [`GET /v1/requests/${id}`]: { body: view({ sendMode: 'real', blockers: [{ code: 'send_permission_missing', message: 'server words' }] }) },
    });
    expect(await screen.findByText(ERROR_MESSAGES.send_permission_missing)).toBeTruthy();
    expect(ERROR_MESSAGES.send_permission_missing).toMatch(/Reconnect Gmail/);
    expect(screen.queryByText('server words')).toBeNull();
  });

  it('uses wording that passes the lint', () => {
    expect(findViolations([copy.requests.realSendTitle, copy.requests.realSendBody, copy.requests.realSentNote, ERROR_MESSAGES.send_permission_missing, ERROR_MESSAGES.real_send_blocked].join(' '))).toEqual([]);
  });
});
