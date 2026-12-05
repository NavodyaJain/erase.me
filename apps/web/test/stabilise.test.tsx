import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { OverviewScreen } from '@/components/OverviewScreen';
import { RequestDetail } from '@/components/RequestDetail';
import { RequestsList } from '@/components/RequestsList';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { problem, renderApp } from './helpers';

const T = '2026-11-20T09:00:00.000Z';
const INBOX = { id: 'inb_1', email: 'asha.mail@example.com', status: 'connected', connectedAt: T, lastScanAt: null };
const company = (n: number) => ({ id: `ucm_${n}`, company: `Examplo ${n}`, domain: `examplo${n}.example`, firstSeen: '2024-03-02', lastSeen: '2026-10-15', signals: ['receipt'], confidence: 'high', mustKeep: false, category: 'saas', selfServeUrl: null, kept: false, activity: null, openRequest: null });
const scan = (status: string, foundCount: number) => ({ body: { scan: { id: 'scn_1', inboxId: INBOX.id, status, progressPct: status === 'done' ? 100 : 40, foundCount, startedAt: null, finishedAt: null, errorCode: null } } });
const SCAN = 'GET /v1/inboxes/inb_1/scan';

describe('the company list keeps up with a scan', () => {
  const base = { 'GET /v1/inboxes': { body: { inboxes: [INBOX] } }, 'GET /v1/requests': { body: { requests: [] } } };

  it('grows while the scan runs and shows what it found when it ends, without a reload', async () => {
    let found = 0;
    const { api } = renderApp(<OverviewScreen />, {
      ...base,
      'GET /v1/companies': () => ({ body: { companies: Array.from({ length: found }, (_, i) => company(i + 1)) } }),
      [SCAN]: (_r, n) => {
        found = n === 1 ? 0 : n === 2 ? 1 : 2;
        return scan(n < 3 ? 'running' : 'done', found);
      },
    });
    expect((await screen.findAllByText('Examplo 1', {}, { timeout: 4000 }))[0]).toBeTruthy(); // while still running
    expect((await screen.findAllByText('Examplo 2', {}, { timeout: 4000 }))[0]).toBeTruthy(); // once it ended
    const calls = api.calls('GET /v1/companies').length;
    await new Promise((r) => setTimeout(r, 2000));
    expect(api.calls('GET /v1/companies')).toHaveLength(calls); // finished: no more asking
  }, 15_000);

  it('asks again when the scan turns out to have finished after the list was first read', async () => {
    renderApp(<OverviewScreen />, {
      ...base,
      'GET /v1/companies': (_r, n) => ({ body: { companies: n === 1 ? [] : [company(1)] } }),
      [SCAN]: async () => {
        await new Promise((r) => setTimeout(r, 80)); // the empty list is already in
        return scan('done', 1);
      },
    });
    expect((await screen.findAllByText('Examplo 1', {}, { timeout: 4000 }))[0]).toBeTruthy();
  });

  it('is not disturbed when an inbox has never been scanned', async () => {
    const { api } = renderApp(<OverviewScreen />, { ...base, 'GET /v1/companies': { body: { companies: [] } }, [SCAN]: problem(404, 'not_found') });
    await screen.findByText(copy.overview.list.emptyScanned);
    await new Promise((r) => setTimeout(r, 200));
    expect(api.calls('GET /v1/companies')).toHaveLength(1);
  });
});

const ID = 'req_00000000000000000000000001';
const followup = { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] };
const view = (status: 'drafted' | 'sent', events: unknown[] = []) => ({
  request: { id: ID, status, channel: 'email', createdAt: T, updatedAt: T, sentAt: status === 'sent' ? T : null, dueAt: status === 'sent' ? '2026-12-20T09:00:00.000Z' : null },
  company: { id: 'cmp_1', name: 'Examplo', mustKeep: false, kept: false, selfServeUrl: null },
  contact: { channel: 'email', formUrl: null },
  useForm: false,
  draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request to erase my personal data', body: 'First message', hash: 'v1', createdBy: 'template', createdAt: T },
  approved: status === 'sent',
  events,
  canSend: false,
  blockers: [],
  replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
  outcome: status === 'sent' ? { value: 'no_answer_yet', setByUser: false, at: null } : null,
  canSetOutcome: status === 'sent',
  canMarkSubmitted: false,
  followup,
});

describe('after sending from the request screen', () => {
  const routes = (delivery: 'fake' | 'real') => {
    const sent = view('sent', [{ type: 'sent', actor: 'user', at: T, payload: { delivery } }]);
    const app = renderApp(<RequestDetail id={ID} />, {
      [`GET /v1/requests/${ID}`]: { body: view('drafted') },
      [`POST /v1/requests/${ID}/approve`]: { body: view('drafted') },
      [`POST /v1/requests/${ID}/send`]: () => {
        app.api.set(`GET /v1/requests/${ID}`, { body: sent });
        return { body: { request: { id: ID, status: 'sent', sentAt: T, dueAt: T }, delivery, notice: 'server words' } };
      },
    });
    return app;
  };

  it.each(['fake', 'real'] as const)('says "Sent." and keeps saying it once the approve card has gone (%s send)', async (delivery) => {
    const { container } = routes(delivery);
    await userEvent.click(await screen.findByRole('button', { name: copy.requests.sendConfirm }));
    await waitFor(() => expect(screen.queryByRole('button', { name: copy.requests.sendConfirm })).toBeNull()); // the card is gone
    await new Promise((r) => setTimeout(r, 150));
    const confirmation = screen.getByText(copy.requests.resultSent);
    expect(confirmation.closest('[role="status"], [role="alert"]')).toBeTruthy(); // announced, not only drawn
    // The test-send notice appears once, and only for a test send.
    expect(screen.queryAllByText(copy.requests.fakeNotice)).toHaveLength(delivery === 'fake' ? 1 : 0);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('says nothing of the kind on a request that was sent earlier', async () => {
    renderApp(<RequestDetail id={ID} />, { [`GET /v1/requests/${ID}`]: { body: view('sent') } });
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText(copy.requests.resultSent)).toBeNull();
  });
});

describe('moving between the list, a request and review', () => {
  const item = (n: number, status: string) => ({ id: `req_${n}`, status, company: { name: `Examplo ${n}`, mustKeep: false }, channel: 'email', outcome: null, createdAt: T, updatedAt: T, sentAt: status === 'drafted' || status === 'approved' ? null : T, dueAt: null, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false } });
  const list = (items: unknown[]) => ({ 'GET /v1/requests': { body: { requests: items } } });

  it.each(['drafted', 'approved'])('the list links to "Review and send" while a draft is %s', async (status) => {
    const { container } = renderApp(<RequestsList />, list([item(1, status), item(2, 'sent')]));
    const link = await screen.findByRole('link', { name: copy.overview.reviewDrafts(1) });
    expect(link.getAttribute('href')).toBe('/requests/review');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('and not when nothing is waiting for review', async () => {
    renderApp(<RequestsList />, list([item(2, 'sent')]));
    await screen.findByRole('link', { name: 'Examplo 2' });
    expect(screen.queryByRole('link', { name: /^Review \d/ })).toBeNull();
  });

  it('a request page links back to the list, and to review only while it can still be sent', async () => {
    const unsent = renderApp(<RequestDetail id={ID} />, { [`GET /v1/requests/${ID}`]: { body: view('drafted') } });
    expect((await screen.findByRole('link', { name: copy.requests.backToList })).getAttribute('href')).toBe('/requests');
    expect(screen.getByRole('link', { name: copy.requests.reviewTitle }).getAttribute('href')).toBe('/requests/review');
    unsent.unmount();
    renderApp(<RequestDetail id={ID} />, { [`GET /v1/requests/${ID}`]: { body: view('sent') } });
    expect((await screen.findByRole('link', { name: copy.requests.backToList })).getAttribute('href')).toBe('/requests');
    expect(screen.queryByRole('link', { name: /^Review \d/ })).toBeNull();
  });
});
