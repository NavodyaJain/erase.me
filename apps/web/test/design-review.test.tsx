// Review and send, and the approval hint on a request page (stage D, audit group G4; kept differences in ADR 0016).
// Nothing here changes what may be approved: the same tests of the approval rules run unchanged in requests.test.tsx.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { RequestDetail } from '@/components/RequestDetail';
import { ReviewScreen } from '@/components/ReviewScreen';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const T = '2026-11-20T09:00:00.000Z';
const view = (n: number, over: { status?: string; blockers?: unknown[] } = {}) => {
  const id = `req_${n}`;
  return {
    request: { id, status: over.status ?? 'drafted', channel: 'email', createdAt: T, updatedAt: T, sentAt: null, dueAt: null },
    company: { id: `cmp_${n}`, name: `Examplo ${n}`, mustKeep: false, kept: false, selfServeUrl: null },
    contact: { channel: 'email', formUrl: null },
    useForm: false,
    draft: { version: 1, to: 'privacy@examplo.example', subject: 'Request', body: `Body ${n}`, hash: `hash-${n}`, createdBy: 'template', createdAt: T },
    approved: false, events: [], canSend: false, blockers: over.blockers ?? [],
    replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
    outcome: null, canSetOutcome: false, canMarkSubmitted: false,
    followup: { state: 'none', dueAt: null, remaining: 1, sequence: null, sentAt: null, draft: null, approved: false, canCreate: false, canSend: false, canMarkSubmitted: false, blockers: [] },
  };
};
const listItem = (v: ReturnType<typeof view>) => ({ ...v.request, company: { name: v.company.name, mustKeep: false }, outcome: null, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false } });
const routes = (...views: ReturnType<typeof view>[]) =>
  Object.fromEntries([
    ['GET /v1/requests', { body: { requests: views.map(listItem) } }],
    ...views.map((v) => [`GET /v1/requests/${v.request.id}`, { body: v }]),
  ]);
const review = async (...views: ReturnType<typeof view>[]) => {
  const r = renderApp(<ReviewScreen />, routes(...views));
  await screen.findByRole('checkbox', { name: copy.requests.choose(views[0]!.company.name) });
  return r;
};

describe('review and send, as drawn', () => {
  it('says how many drafts are ready and leads back to the requests (G4.1)', async () => {
    await review(view(1), view(2));
    const title = screen.getByRole('heading', { level: 1, name: copy.requests.ready(2) });
    const back = within(title.closest('.page-head') as HTMLElement).getByRole('link', { name: copy.requests.title });
    expect(back.getAttribute('href')).toBe('/requests');
    expect(copy.requests.ready(1)).toBe('1 draft ready');
    expect(screen.getByText(copy.requests.reviewSub)).toBeTruthy(); // the rule about opening drafts is still stated
  });

  it('keeps the whole draft in a compact card (G4.4)', async () => {
    const { container } = await review(view(1));
    expect(container.querySelector('li.review-card')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: copy.requests.open }));
    const box = screen.getByText('Body 1').closest('.draft-box') as HTMLElement;
    expect(box.textContent).toContain('privacy@examplo.example');
    expect(box.textContent).toContain('Request');
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('has a full-width approve button with the approval rule under it (G4.7, G4.8)', async () => {
    await review(view(1));
    const button = screen.getByRole('button', { name: copy.requests.approveAndSend(0) }) as HTMLButtonElement;
    const bar = button.closest('.send-bar') as HTMLElement;
    expect(button.disabled).toBe(true);
    expect(button.classList.contains('ui-btn-block')).toBe(true);
    const rule = within(bar).getByText(copy.requests.approveHelp);
    expect(button.compareDocumentPosition(rule) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('"Skip" unticks and closes that draft only, and approves nothing (G4.9)', async () => {
    const { api } = await review(view(1), view(2));
    for (const n of [1, 2]) await userEvent.click(screen.getByRole('checkbox', { name: copy.requests.choose(`Examplo ${n}`) }));
    for (const b of screen.getAllByRole('button', { name: copy.requests.open })) await userEvent.click(b);
    expect((screen.getByRole('button', { name: copy.requests.approveAndSend(2) }) as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(screen.getAllByRole('button', { name: copy.requests.skip })[0]!);
    expect((screen.getByRole('checkbox', { name: copy.requests.choose('Examplo 1') }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole('checkbox', { name: copy.requests.choose('Examplo 2') }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByText('Body 1')).toBeNull();
    expect(screen.getByText('Body 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.requests.approveAndSend(1) })).toBeTruthy();
    expect(api.calls('POST /v1/requests/req_1/approve')).toHaveLength(0);
    expect(api.calls('POST /v1/requests/req_2/approve')).toHaveLength(0);
  });
});

describe('the approval hint on a request page is about that page (G4.12)', () => {
  const page = async (v: ReturnType<typeof view>) => {
    renderApp(<RequestDetail id="req_1" />, routes(v));
    return (await screen.findByRole('button', { name: copy.requests.sendConfirm })) as HTMLButtonElement;
  };

  it('says approving sends the draft shown', async () => {
    const button = await page(view(1));
    expect(button.disabled).toBe(false);
    expect(screen.getByText(copy.requests.approveHintReady)).toBeTruthy();
    expect(screen.queryByText(copy.requests.approveHelp)).toBeNull(); // nothing here to choose or open
  });

  it('says what stands in the way when the draft is blocked, and the button stays disabled', async () => {
    const button = await page(view(1, { blockers: [{ code: 'draft_unsafe', message: 'x', findings: ['open_placeholder'] }] }));
    expect(button.disabled).toBe(true);
    expect(screen.getByText(copy.requests.approveHintBlocked)).toBeTruthy();
    expect(screen.queryByText(copy.requests.approveHintReady)).toBeNull();
  });

  it('asks for the changes to be saved first when there are unsaved edits', async () => {
    const button = await page(view(1));
    await userEvent.type(screen.getByLabelText(copy.requests.subject), ' changed');
    await waitFor(() => expect(button.disabled).toBe(true));
    expect(screen.getByText(copy.requests.approveHintUnsaved)).toBeTruthy();
  });
});
