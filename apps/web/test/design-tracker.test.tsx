// The request list and the request page (stage D, audit group G5). The wrong-message faults (G5.11, G5.12) are checked
// with a clock that the test moves, so they cannot pass or fail with the calendar.
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { RequestDetail } from '@/components/RequestDetail';
import { RequestsList } from '@/components/RequestsList';
import { copy } from '@/copy/en';
import { replyDueDate } from '@/lib/tracking';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const ID = 'req_00000000000000000000000001';
const SENT = '2026-11-21T09:00:00.000Z';
const DUE = '2026-12-21T09:00:00.000Z';
const dueLine = copy.requests.dueOn('21 Dec 2026');
const rowDue = new RegExp(copy.tracker.rowDue('21 Dec 2026'));

/** Moves the date the app sees. Only Date is faked, so timers and the fake server still run. */
const clock = (iso: string) => vi.setSystemTime(new Date(iso));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock('2026-12-01T09:00:00.000Z');
});
afterEach(() => {
  vi.useRealTimers();
});

const replies = (over: Record<string, unknown> = {}) => ({ count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null, ...over });
const followup = (over: Record<string, unknown> = {}) => ({
  state: 'not_due', dueAt: DUE, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [], ...over,
});
const view = (status: string, over: { replies?: object; followup?: object; outcome?: object } = {}) => ({
  request: { id: ID, status, channel: 'email', createdAt: SENT, updatedAt: SENT, sentAt: SENT, dueAt: DUE },
  company: { id: 'cmp_1', name: 'Examplo', mustKeep: false, kept: false, selfServeUrl: null },
  contact: { channel: 'email', formUrl: null },
  useForm: false,
  draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request', body: 'Message', hash: 'v1', createdBy: 'template', createdAt: SENT },
  approved: true,
  events: [],
  canSend: false,
  blockers: [],
  replies: replies(over.replies as Record<string, unknown>),
  outcome: over.outcome ?? { value: 'no_answer_yet', setByUser: false, at: null },
  canSetOutcome: true,
  canMarkSubmitted: false,
  followup: followup(over.followup as Record<string, unknown>),
});
const detail = async (v: ReturnType<typeof view>) => {
  const r = renderApp(<RequestDetail id={ID} />, { [`GET /v1/requests/${ID}`]: { body: v } });
  await screen.findByRole('heading', { level: 1, name: 'Examplo' });
  return r;
};
const item = (n: number, status: string, over: Record<string, unknown> = {}) => ({
  id: `req_${n}`, status, channel: 'email', createdAt: SENT, updatedAt: SENT, outcome: null,
  company: { name: `Examplo ${n}`, mustKeep: false },
  sentAt: status === 'drafted' ? null : SENT,
  dueAt: status === 'drafted' ? null : DUE,
  replies: { count: 0, automaticCount: 0 },
  followup: { state: 'not_due', canCreate: false },
  ...over,
});
const list = async (...items: ReturnType<typeof item>[]) => {
  const r = renderApp(<RequestsList />, { 'GET /v1/requests': { body: { requests: items } } });
  await screen.findByRole('link', { name: items[0]!.company.name });
  return r;
};

describe('"a reply may be due by" is only said while that is still ahead (G5.11)', () => {
  it.each([
    ['ten days before', '2026-12-11T09:00:00.000Z', true],
    ['late on the day itself', '2026-12-21T23:59:00.000Z', true],
    ['the next morning, before the sweep has run', '2026-12-22T00:01:00.000Z', false],
    ['a month later', '2027-01-20T09:00:00.000Z', false],
  ])('on the request page and the list, %s', async (_when, now, shown) => {
    clock(now);
    await detail(view('sent'));
    expect(screen.queryByText(dueLine, { exact: false }) !== null).toBe(shown);
    cleanup();
    await list(item(1, 'sent'));
    expect(screen.queryByText(rowDue) !== null).toBe(shown);
    expect(screen.getByText(new RegExp(copy.requests.sentOn('21 Nov 2026')))).toBeTruthy();
  });

  it.each([
    ['a reply was found', view('reply_received', { replies: { count: 1, lastAt: SENT } })],
    ['a reply was found and the status has not moved yet', view('sent', { replies: { count: 1, lastAt: SENT } })],
    ['an answer was reported', view('replied_deleted', { outcome: { value: 'confirmed_erased', setByUser: true, at: SENT } })],
    ['the follow-up day passed with nothing', view('no_reply')],
    ['a follow-up was sent', view('no_reply', { followup: { state: 'sent', sentAt: '2026-12-22T09:00:00.000Z' } })],
    ['a follow-up was marked as submitted', view('sent', { followup: { state: 'submitted', sentAt: SENT } })],
  ])('and never once %s, even before the date', async (_why, v) => {
    await detail(v);
    expect(screen.queryByText(dueLine, { exact: false })).toBeNull();
  });

  it('is decided in one place', () => {
    const base = { status: 'sent', replyCount: 0, followupState: 'not_due', dueAt: DUE } as const;
    expect(replyDueDate(base, new Date('2026-12-21T12:00:00Z'))).toBe(DUE);
    expect(replyDueDate(base, new Date('2026-12-22T00:00:00Z'))).toBeNull();
    expect(replyDueDate({ ...base, dueAt: null }, new Date('2026-12-01T00:00:00Z'))).toBeNull();
  });
});

describe('the automatic-reply note says what is true (G5.12)', () => {
  it('while nothing but automatic replies has arrived, the wait goes on', async () => {
    await detail(view('sent', { replies: { automaticCount: 1 } }));
    expect(screen.getByText(copy.replies.automaticNote(1))).toBeTruthy();
  });

  it.each([
    ['a reply from a person was also found', view('reply_received', { replies: { count: 1, automaticCount: 1, lastAt: SENT } })],
    ['the person has reported an answer', view('replied_refused', { replies: { automaticCount: 2 }, outcome: { value: 'refused', setByUser: true, at: SENT } })],
  ])('once %s, it does not say the wait goes on', async (_why, v) => {
    const { container } = await detail(v);
    expect(screen.getByText(copy.replies.automaticAside(v.replies.automaticCount, v.replies.count > 0))).toBeTruthy();
    expect(container.textContent).not.toMatch(/wait goes on/);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });
});

describe('one name for the follow-up (G5.13)', () => {
  it('is "Follow up" on the list and on the request page', () => {
    expect(copy.followup.create).toBe('Follow up');
    expect(copy.tracker.followupBannerAction).toBe('Follow up');
  });
});

describe('the list as the boards draw it', () => {
  it('shows the four counts in one strip, in order, with the note about reports below the requests (G5.1)', async () => {
    const { container } = await list(item(1, 'replied_deleted'), item(2, 'sent'));
    const strip = screen.getByLabelText(copy.tracker.summaryLabel);
    expect(strip.classList.contains('summary-strip')).toBe(true);
    expect([...strip.querySelectorAll('dt')].map((d) => d.textContent)).toEqual([copy.tracker.sent, copy.tracker.replied, copy.tracker.waiting, copy.tracker.erased]);
    const note = screen.getByText(copy.tracker.erasedNote);
    expect(screen.getByRole('list').compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('offers a follow-up in an amber banner (G5.4)', async () => {
    await list(item(1, 'no_reply', { followup: { state: 'due', canCreate: true } }));
    const banner = screen.getByText(copy.tracker.followupBanner('Examplo 1')).closest('.followup-banner');
    expect(within(banner as HTMLElement).getByRole('link', { name: copy.tracker.followupBannerAction }).classList.contains('button-ink')).toBe(true);
  });

  it('filters with a segmented control that counts each group (G5.5)', async () => {
    await list(item(1, 'replied_deleted'), item(2, 'sent'), item(3, 'sent'));
    const group = screen.getByRole('group', { name: copy.tracker.filterLabel });
    expect(group.classList.contains('segmented')).toBe(true);
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['All 3', 'Needs you 0', 'Waiting 2', 'Reported erased 1']);
    await userEvent.click(within(group).getByRole('button', { name: 'Reported erased 1' }));
    expect(screen.queryByRole('link', { name: 'Examplo 2' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Examplo 1' })).toBeTruthy();
  });

  it('explains the progress bar with a legend (G5.7)', async () => {
    const { container } = await list(item(1, 'sent'));
    const legend = container.querySelector('.progress-legend');
    expect(legend?.getAttribute('aria-hidden')).toBe('true'); // each bar already says its step
    expect([...(legend?.children ?? [])].map((c) => c.textContent)).toEqual(['Sent', 'Replied', 'Reported erased']);
  });

  it.each([
    ['a draft is waiting', [item(1, 'drafted')], copy.tracker.counts(0, 0)],
    ['nothing is waiting for review', [item(1, 'replied_deleted'), item(2, 'sent')], copy.tracker.counts(2, 1)],
  ])('says under the title what is true when %s (G5.9)', async (_when, items, sub) => {
    await list(...(items as ReturnType<typeof item>[]));
    expect(document.querySelector('.page-sub')?.textContent).toBe(sub);
  });

  it('says nothing under the title when there are no requests', async () => {
    renderApp(<RequestsList />, { 'GET /v1/requests': { body: { requests: [] } } });
    await screen.findByText(copy.requests.listEmpty);
    expect(document.querySelector('.page-sub')).toBeNull();
  });
});
