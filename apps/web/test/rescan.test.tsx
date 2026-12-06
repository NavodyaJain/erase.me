// Scan again, automatic rescans and the two display fixes (roadmap 1.13).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ConsentPanel } from '@/components/ConsentPanel';
import { ConnectScreen } from '@/components/ConnectScreen';
import { NotMineScreen } from '@/components/NotMineScreen';
import { OverviewScreen } from '@/components/OverviewScreen';
import { ReviewScreen } from '@/components/ReviewScreen';
import { copy } from '@/copy/en';
import { formatDateTime } from '@/lib/format';
import { findViolations } from './banned';
import { nav, resetNav } from './navigation';
import { problem, renderApp } from './helpers';

const inbox = (over: Record<string, unknown> = {}) => ({
  id: 'inb_1', email: 'asha@example.com', status: 'connected', connectedAt: '2026-11-01T09:00:00.000Z', lastScanAt: '2026-11-20T14:05:00.000Z',
  autoResyncHours: 24, autoResyncNoticePending: false, ...over,
});
const company = (n: number, over: Record<string, unknown> = {}) => ({
  id: `ucm_${n}`, company: `Examplo ${n}`, domain: `examplo${n}.example`, firstSeen: '2025-01-01', lastSeen: '2026-11-01', signals: ['welcome'], confidence: 'high',
  mustKeep: false, category: 'saas', selfServeUrl: null, kept: false, activity: null, openRequest: null, newSinceLastScan: false, contact: null, ...over,
});
const base = (inboxes: unknown[], companies: unknown[] = []) => ({
  'GET /v1/inboxes': { body: { inboxes } },
  'GET /v1/companies': { body: { companies, excluded: [] } },
  'GET /v1/requests': { body: { requests: [] } },
  'GET /v1/scan-limits': { body: { maxMessages: 50000, windowYears: null } },
  'GET /v1/inboxes/inb_1/scan': problem(404, 'not_found'),
});

describe('Scan again on the Overview', () => {
  it('starts a scan for each connected inbox, says when they were last scanned, and shows the limit', async () => {
    const { api, container } = renderApp(<OverviewScreen />, {
      ...base([inbox(), inbox({ id: 'inb_2', email: 'b@example.com' }), inbox({ id: 'inb_3', email: 'c@example.com', status: 'disconnected' })], [company(1)]),
      'POST /v1/inboxes/inb_1/scan': { status: 202, body: { scan: { id: 's1', inboxId: 'inb_1', status: 'queued', progressPct: 0, foundCount: 0, startedAt: null, finishedAt: null, errorCode: null } } },
      'POST /v1/inboxes/inb_2/scan': { status: 202, body: { scan: { id: 's2', inboxId: 'inb_2', status: 'queued', progressPct: 0, foundCount: 0, startedAt: null, finishedAt: null, errorCode: null } } },
      'GET /v1/inboxes/inb_2/scan': problem(404, 'not_found'),
    });
    expect(await screen.findByText(copy.connect.lastScanned(formatDateTime('2026-11-20T14:05:00.000Z')))).toBeTruthy();
    expect(await screen.findByText(copy.connect.limit('50,000', null))).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: copy.overview.list.scanAgain }));
    await waitFor(() => expect(api.calls('POST /v1/inboxes/inb_2/scan')).toHaveLength(1));
    expect(api.calls('POST /v1/inboxes/inb_1/scan')).toHaveLength(1);
    expect(api.calls('POST /v1/inboxes/inb_3/scan')).toHaveLength(0); // not connected
    expect(api.calls('POST /v1/inboxes/inb_1/scan')[0]?.headers.get('x-csrf-token')).toBe('csrf-token-1');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('shows "New since last scan", and a "New" mark on the row, only for companies found in the latest scan', async () => {
    renderApp(<OverviewScreen />, base([inbox()], [company(1), company(2, { newSinceLastScan: true })]));
    expect(await screen.findByRole('heading', { name: `${copy.overview.list.newTitle} · 1` })).toBeTruthy();
    const card = screen.getByRole('heading', { name: `${copy.overview.list.newTitle} · 1` }).closest('.ui-card') as HTMLElement;
    expect(within(card).getByText('Examplo 2')).toBeTruthy();
    expect(within(card).queryByText('Examplo 1')).toBeNull();
    expect(screen.getAllByText(copy.overview.list.newChip)).toHaveLength(1);
  });

  it('says nothing is new when nothing is', async () => {
    renderApp(<OverviewScreen />, base([inbox()], [company(1)]));
    await screen.findAllByText('Examplo 1');
    expect(screen.queryByText(new RegExp(copy.overview.list.newTitle))).toBeNull();
  });
});

describe('the schedule on Connect', () => {
  it('offers 6, 12 and 24 hours and Off, with 24 chosen by default, and saves a change', async () => {
    const { api } = renderApp(<ConnectScreen />, { ...base([inbox()]), 'PUT /v1/inboxes/inb_1/auto-resync': { body: { inbox: inbox({ autoResyncHours: 12 }) } } });
    const select = (await screen.findByLabelText(copy.connect.auto.label)) as HTMLSelectElement;
    expect([...select.options].map((o) => o.text)).toEqual([6, 12, 24, 0].map((h) => copy.connect.auto.options[h as 6 | 12 | 24 | 0]));
    expect(select.value).toBe('24');
    await userEvent.selectOptions(select, '12');
    await waitFor(() => expect(api.calls('PUT /v1/inboxes/inb_1/auto-resync')[0]?.body).toEqual({ hours: 12 }));
    expect(screen.getByText(copy.connect.lastScanned(formatDateTime('2026-11-20T14:05:00.000Z')))).toBeTruthy();
    expect(screen.getByText(copy.connect.limit('50,000', null))).toBeTruthy();
  });

  it('shows the one-time notice, and stops once it is dismissed', async () => {
    const { api } = renderApp(<ConnectScreen />, {
      ...base([inbox({ autoResyncNoticePending: true })]),
      'POST /v1/inboxes/inb_1/auto-resync-notice': { body: { inbox: inbox() } },
    });
    expect(await screen.findByText(copy.connect.auto.noticeTitle)).toBeTruthy();
    expect(screen.getAllByText(/headers only/).length).toBeGreaterThan(0);
    api.set('GET /v1/inboxes', { body: { inboxes: [inbox()] } });
    await userEvent.click(screen.getByRole('button', { name: copy.connect.auto.gotIt }));
    await waitFor(() => expect(screen.queryByText(copy.connect.auto.noticeTitle)).toBeNull());
    expect(api.calls('POST /v1/inboxes/inb_1/auto-resync-notice')).toHaveLength(1);
  });

  it('shows no notice when the schedule is off or there is nothing pending', async () => {
    renderApp(<ConnectScreen />, base([inbox({ autoResyncHours: 0 })]));
    await screen.findByLabelText(copy.connect.auto.label);
    expect(screen.queryByText(copy.connect.auto.noticeTitle)).toBeNull();
  });
});

describe('the consent text', () => {
  it('says the inbox is rescanned on a schedule, and that it reads headers only', () => {
    const { container } = renderApp(<ConsentPanel />);
    const line = screen.getByText(copy.consent.often.body);
    expect(line.closest('.consent-line')?.textContent).toContain(copy.consent.often.heading);
    expect(copy.consent.often.body).toMatch(/schedule/);
    expect(copy.consent.often.body).toMatch(/every 24 hours/);
    expect(copy.consent.often.body).toMatch(/headers only/);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });
});

describe('"Not mine" page', () => {
  it('is headed "Not mine" and goes back to where the person came from', async () => {
    resetNav('/overview/not-mine');
    window.history.pushState({}, '', '/a');
    window.history.pushState({}, '', '/overview/not-mine');
    renderApp(<NotMineScreen />, { 'GET /v1/companies': { body: { companies: [], excluded: [] } } });
    expect(screen.getByRole('heading', { level: 1, name: copy.overview.notMine.title })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: new RegExp(copy.overview.notMine.back) }));
    expect(nav.back).toHaveBeenCalledTimes(1);
    expect(nav.push).not.toHaveBeenCalled();
  });
});

describe('Review and send', () => {
  const view = (status: string) => ({
    request: { id: 'req_1', status, channel: 'email', createdAt: '2026-11-20T09:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z', sentAt: status === 'sent' ? '2026-11-20T09:00:00.000Z' : null, dueAt: null },
    company: { id: 'cmp_1', name: 'Examplo', mustKeep: false, kept: false, selfServeUrl: null }, contact: { channel: 'email', formUrl: null }, useForm: false,
    draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request', body: 'Body', hash: 'h1', createdBy: 'template', createdAt: '2026-11-20T09:00:00.000Z' },
    approved: status !== 'drafted', events: [], canSend: false, blockers: [], replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
    outcome: null, canSetOutcome: status === 'sent', canMarkSubmitted: false, possibleReply: null, reminderDue: false,
    followup: { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] },
  });
  const item = (v: ReturnType<typeof view>) => ({ ...v.request, company: { name: 'Examplo', mustKeep: false }, contactFound: true, possibleReply: false, reminderDue: false, outcome: null, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false } });
  const show = (status: string) => {
    const v = view(status);
    return renderApp(<ReviewScreen />, { 'GET /v1/requests': { body: { requests: [item(v)] } }, 'GET /v1/requests/req_1': { body: v } });
  };

  it('says "Not opened yet" for a draft that has not been opened', async () => {
    show('drafted');
    expect(await screen.findByText(copy.requests.notOpened)).toBeTruthy();
  });

  it('never says it beside a request that has been sent', async () => {
    // A sent request stays on this screen with its result until the page is left; it has nothing left to open.
    const v = view('approved');
    const sent = view('sent');
    let calls = 0;
    const { api } = renderApp(<ReviewScreen />, {
      'GET /v1/requests': { body: { requests: [item(v)] } },
      'GET /v1/requests/req_1': () => ({ body: calls++ < 2 ? v : sent }),
      'POST /v1/requests/req_1/approve': { body: v },
      'POST /v1/requests/req_1/send': { body: { request: { id: 'req_1', status: 'sent', sentAt: sent.request.sentAt, dueAt: '2026-12-20T09:00:00.000Z' }, delivery: 'fake', notice: 'test' } },
    });
    await userEvent.click(await screen.findByRole('checkbox', { name: copy.requests.choose('Examplo') }));
    await userEvent.click(screen.getByRole('button', { name: copy.requests.open }));
    await userEvent.click(screen.getByRole('button', { name: copy.requests.approveAndSend(1) }));
    expect(await screen.findByText(copy.requests.resultSent)).toBeTruthy();
    expect(api.calls('POST /v1/requests/req_1/send')).toHaveLength(1);
    expect(screen.queryByText(copy.requests.notOpened)).toBeNull();
  });
});
