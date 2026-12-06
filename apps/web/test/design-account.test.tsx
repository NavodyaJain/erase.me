// Sign-in, "Your data", deleted, offline, install hint and the request page, as the approved boards draw them
// (stage D). Parts the boards mark "(planned)" are board notes and are not built.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import OfflinePage from '@/app/offline/page';
import { ConsentPanel } from '@/components/ConsentPanel';
import { RequestDetail } from '@/components/RequestDetail';
import { YourDataScreen } from '@/components/YourDataScreen';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const T = '2026-11-20T09:00:00.000Z';
const follows = (earlier: Element, later: Element) => Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('the consent panel', () => {
  it('says exactly the accepted "What we read", with headers used only as they pass through', () => {
    expect(copy.consent.read.body).toBe(
      'Message headers only: sender, date, subject and whether it is a mailing list. We use them as they pass through to spot sign-up, receipt and account emails. We do not open message bodies or attachments.',
    );
  });

  it('keeps all four statements, each on one line with its heading, as drawn', () => {
    const { container } = renderApp(<ConsentPanel />);
    const items = [...container.querySelectorAll('.consent-line')];
    const c = copy.consent;
    expect(items.map((i) => i.textContent)).toEqual([c.read, c.keep, c.later, c.never, c.often].map((x) => `${x.heading}. ${x.body}`));
    expect(screen.getByText(c.disconnect)).toBeTruthy();
  });
});

const deletion = (status: 'active' | 'deleting') => ({
  'GET /v1/me/deletion': {
    body: { status, requestedAt: status === 'active' ? null : T, deleteAfter: status === 'active' ? null : '2026-12-06T00:00:00.000Z', canUndo: status !== 'active', googleAccess: { notRevoked: 0 } },
  },
});

describe('"Your data", as drawn', () => {
  it('puts what is held beside "Delete my data", with full-width buttons, and nothing planned', async () => {
    const { container } = renderApp(<YourDataScreen />, deletion('active'));
    const holds = await screen.findByRole('heading', { name: copy.yourData.holdsTitle });
    const grid = holds.closest('.account-grid') as HTMLElement;
    expect(grid.children).toHaveLength(2);
    expect(within(grid.children[1] as HTMLElement).getByRole('button', { name: copy.yourData.deleteTitle })).toBeTruthy();
    expect(holds.closest('.board-buttons')).not.toBeNull();
    expect(screen.getByRole('button', { name: copy.common.signOut }).closest('.page-head')).not.toBeNull();
    expect(container.textContent).not.toMatch(/Download my data|planned/i);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('keeps the pending screen in one column', async () => {
    const { container } = renderApp(<YourDataScreen />, deletion('deleting'));
    await screen.findByRole('button', { name: copy.yourData.undo });
    expect(container.querySelector('.account-grid')).toBeNull();
    expect(container.querySelector('.board-buttons')).not.toBeNull();
  });
});

describe('offline, as drawn', () => {
  it('shows the brand and a full-width "Try again"', () => {
    const { container } = renderApp(<OfflinePage />);
    expect(container.querySelector('.brand .brand-mark')).not.toBeNull();
    expect(screen.getByRole('link', { name: copy.offline.retry }).classList.contains('ui-btn-block')).toBe(true);
  });
});

const view = (status: string, over: Record<string, unknown> = {}) => {
  const unsent = status === 'drafted';
  return {
    request: { id: 'req_1', status, channel: 'email', createdAt: T, updatedAt: T, sentAt: unsent ? null : T, dueAt: unsent ? null : '2027-01-20T09:00:00.000Z' },
    company: { id: 'cmp_1', name: 'Examplo', mustKeep: false, kept: false, selfServeUrl: null },
    contact: { channel: 'email', formUrl: null },
    useForm: false,
    draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request', body: 'Message', hash: 'v1', createdBy: 'template', createdAt: T },
    approved: !unsent, events: [], canSend: false, blockers: [],
    replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
    outcome: unsent ? null : { value: 'no_answer_yet', setByUser: false, at: null },
    canSetOutcome: !unsent, canMarkSubmitted: false,
    followup: { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] },
    ...over,
  };
};
const request = async (v: ReturnType<typeof view>) => {
  const r = renderApp(<RequestDetail id="req_1" />, { 'GET /v1/requests/req_1': { body: v } });
  await screen.findByRole('heading', { level: 1, name: 'Examplo' });
  return r;
};

describe('the request page, as drawn', () => {
  it('does not say "Sent" twice, and names any other status before the dates', async () => {
    const { container } = await request(view('no_reply'));
    const line = container.querySelector('.request-status') as HTMLElement;
    expect([...line.children].map((c) => c.textContent)).toEqual([copy.labels.requestStatus.no_reply, copy.requests.sentOn('20 Nov 2026')]);
  });

  it('says the status in words under the title, beside the dates', async () => {
    const { container } = await request(view('sent'));
    const head = container.querySelector('.page-head') as HTMLElement;
    expect(head.querySelector('.ui-chip')).toBeNull();
    const line = head.querySelector('.request-status') as HTMLElement;
    expect(line.textContent?.startsWith(copy.requests.sentOn('20 Nov 2026'))).toBe(true);
    expect(line.children).toHaveLength(1);
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('puts a draft’s editor beside its approval, with "Close this request" as a link inside it', async () => {
    const { container } = await request(view('drafted'));
    const grid = container.querySelector('.request-draft') as HTMLElement;
    expect(grid.children).toHaveLength(2);
    const approval = grid.children[1] as HTMLElement;
    expect(within(approval).getByRole('button', { name: copy.requests.sendConfirm })).toBeTruthy();
    expect(within(approval).getByRole('button', { name: copy.requests.markClosed }).classList.contains('link-button')).toBe(true);
    expect(follows(grid.children[0] as Element, approval)).toBe(true); // approve stays below the editor on a phone (ADR 0016)
    expect(screen.getAllByRole('button', { name: copy.requests.markClosed })).toHaveLength(1);
  });

  it('shows a reported answer first', async () => {
    await request(view('replied_deleted', { outcome: { value: 'confirmed_erased', setByUser: true, at: T } }));
    expect(follows(screen.getByRole('heading', { name: copy.outcome.title }), screen.getByRole('heading', { name: copy.replies.title }))).toBe(true);
  });

  it('shows replies first while no answer is recorded, with the four answers that exist', async () => {
    const { container } = await request(view('sent'));
    expect(follows(screen.getByRole('heading', { name: copy.replies.title }), screen.getByRole('heading', { name: copy.outcome.title }))).toBe(true);
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(container.textContent).not.toMatch(/record-keeping|planned/i);
  });
});
