// "Not mine" (F2-AC3) on the company list and its own list with undo, as the approved boards draw them.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { NotMineScreen } from '@/components/NotMineScreen';
import { OverviewScreen } from '@/components/OverviewScreen';
import { copy } from '@/copy/en';
import { ERROR_MESSAGES } from '@/copy/errors';
import { findViolations } from './banned';
import { problem, renderApp } from './helpers';

const n = copy.overview.notMine;
const c = copy.overview.company;
const id = (i: number) => `ucm_${i}`;
const company = (i: number, over: Record<string, unknown> = {}) => ({
  id: id(i), company: `Examplo ${i}`, domain: `examplo${i}.example`, firstSeen: '2025-01-01', lastSeen: '2026-11-01', signals: ['welcome'],
  confidence: 'high', mustKeep: false, category: 'ecommerce', selfServeUrl: null, kept: false, activity: null, openRequest: null, ...over,
});
const excluded = (i: number, markedAt = '2026-11-02T10:00:00.000Z') => ({ id: id(i), company: `Examplo ${i}`, domain: `examplo${i}.example`, markedAt });
const routes = (companies: unknown[], marked: unknown[] = []) => ({
  'GET /v1/companies': { body: { companies, excluded: marked } },
  'GET /v1/requests': { body: { requests: [] } },
  'GET /v1/inboxes': { body: { inboxes: [] } },
});
const button = (label: string, i: number) => screen.getByRole('button', { name: `${label}: Examplo ${i}` });

afterEach(() => vi.useRealTimers());

describe('a company row, as the board draws it', () => {
  it('has the checkbox, the first letter, and "Draft request", "Keep this" and "Not mine"', async () => {
    const { container } = renderApp(<OverviewScreen />, routes([company(1), company(2)]));
    await screen.findByText('Examplo 1');
    expect(screen.getByRole('heading', { name: `${copy.overview.list.title} · 2` })).toBeTruthy();
    expect(container.querySelector('.company-letter')?.textContent).toBe('E');
    const row = button(n.action, 1).closest('li') as HTMLElement;
    expect([...row.querySelectorAll('.company-links > *')].map((x) => x.textContent)).toEqual([c.draftOne, c.keepLabel, n.action]);
    expect(within(row).getByRole('checkbox', { name: c.select('Examplo 1') })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('drafts one company from its own link, and several with the checkboxes', async () => {
    const { api } = renderApp(<OverviewScreen />, { ...routes([company(1), company(2)]), 'POST /v1/requests/drafts': { body: { results: [] } } });
    await screen.findByText('Examplo 1');
    await userEvent.click(button(c.draftOne, 2));
    await waitFor(() => expect(api.calls('POST /v1/requests/drafts')).toHaveLength(1));
    expect(api.calls('POST /v1/requests/drafts')[0]?.body).toEqual({ userCompanyIds: [id(2)] });

    for (const i of [1, 2]) await userEvent.click(screen.getByRole('checkbox', { name: c.select(`Examplo ${i}`) }));
    await userEvent.click(screen.getByRole('button', { name: copy.overview.draft.action(2) }));
    await waitFor(() => expect(api.calls('POST /v1/requests/drafts')).toHaveLength(2));
    expect(api.calls('POST /v1/requests/drafts')[1]?.body).toEqual({ userCompanyIds: [id(1), id(2)] });
  });

  it('says a draft is not sent, and keeps the way to open it', async () => {
    renderApp(<OverviewScreen />, routes([company(1, { openRequest: { id: 'req_1', status: 'drafted' } })]));
    expect(await screen.findByText(c.draftNotSent)).toBeTruthy();
    expect(screen.getByRole('link', { name: c.openRequestLink }).getAttribute('href')).toBe('/requests/req_1');
    expect(screen.queryByRole('button', { name: `${c.draftOne}: Examplo 1` })).toBeNull();
    expect(button(n.action, 1)).toBeTruthy();
  });
});

describe('marking a company "not mine"', () => {
  it('asks first, in the board’s words, and "Cancel" changes nothing', async () => {
    const { api, container } = renderApp(<OverviewScreen />, routes([company(1)]));
    await screen.findByText('Examplo 1');
    await userEvent.click(button(n.action, 1));
    const heading = screen.getByRole('heading', { name: n.confirmTitle('Examplo 1') });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText(n.confirmBody)).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: n.cancel }));
    expect(screen.queryByRole('heading', { name: n.confirmTitle('Examplo 1') })).toBeNull();
    expect(document.activeElement).toBe(button(n.action, 1));
    expect(api.requests.filter((r) => r.method !== 'GET')).toEqual([]);
  });

  it('sends PUT with the CSRF header only on "Mark as not mine", then the company moves to the other list', async () => {
    const { api } = renderApp(<OverviewScreen />, {
      ...routes([company(1), company(2)]),
      'GET /v1/companies': (_r, call) => ({ body: call === 1 ? { companies: [company(1), company(2)], excluded: [] } : { companies: [company(2)], excluded: [excluded(1)] } }),
      [`PUT /v1/companies/${id(1)}/not-mine`]: { body: { company: excluded(1) } },
    });
    await screen.findByText('Examplo 1');
    await userEvent.click(button(n.action, 1));
    await userEvent.click(screen.getByRole('button', { name: n.confirm }));
    const link = await screen.findByRole('link', { name: n.listLink(1) });
    expect(link.getAttribute('href')).toBe('/overview/not-mine');
    expect(api.calls(`PUT /v1/companies/${id(1)}/not-mine`)[0]?.headers.get('x-csrf-token')).toBe('csrf-token-1');
    await waitFor(() => expect(screen.queryByText('examplo1.example', { exact: false })).toBeNull());
    expect(screen.getByText(n.moved('Examplo 1'))).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(link));
  });

  it('keeps the company and says why when a message is being sent', async () => {
    renderApp(<OverviewScreen />, { ...routes([company(1)]), [`PUT /v1/companies/${id(1)}/not-mine`]: problem(409, 'send_in_progress') });
    await screen.findByText('Examplo 1');
    await userEvent.click(button(n.action, 1));
    await userEvent.click(screen.getByRole('button', { name: n.confirm }));
    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_MESSAGES.send_in_progress);
    expect(screen.getByRole('heading', { name: n.confirmTitle('Examplo 1') })).toBeTruthy();
    expect(screen.getByText('Examplo 1')).toBeTruthy();
  });

  it('shows no link while nothing is marked', async () => {
    renderApp(<OverviewScreen />, routes([company(1)]));
    await screen.findByText('Examplo 1');
    expect(screen.queryByRole('link', { name: /^Not mine/ })).toBeNull();
  });
});

describe('the "not mine" list', () => {
  it('lists each with the day it was marked, an undo and the board’s note', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-20T12:00:00Z'));
    const { container } = renderApp(<NotMineScreen />, routes([], [excluded(1, '2026-11-20T08:00:00.000Z'), excluded(2)]));
    expect(await screen.findByRole('heading', { name: n.listLink(2) })).toBeTruthy();
    expect(screen.getByText(`examplo1.example · ${n.marked(n.today)}`)).toBeTruthy();
    expect(screen.getByText(`examplo2.example · ${n.marked('2 Nov 2026')}`)).toBeTruthy();
    expect(screen.getByText(n.note)).toBeTruthy();
    expect(screen.getByRole('button', { name: new RegExp(n.back) })).toBeTruthy(); // goes back to where the person came from
    expect(screen.getAllByRole('button', { name: /^Undo for/ })).toHaveLength(2);
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('undoes with DELETE and says the company is back', async () => {
    const { api } = renderApp(<NotMineScreen />, {
      'GET /v1/companies': (_r, call) => ({ body: { companies: [], excluded: call === 1 ? [excluded(1)] : [] } }),
      [`DELETE /v1/companies/${id(1)}/not-mine`]: { body: { company: company(1) } },
    });
    await userEvent.click(await screen.findByRole('button', { name: n.undoFor('Examplo 1') }));
    expect(await screen.findByText(n.restored('Examplo 1'))).toBeTruthy();
    expect(await screen.findByText(n.empty)).toBeTruthy();
    expect(api.calls(`DELETE /v1/companies/${id(1)}/not-mine`)[0]?.headers.get('x-csrf-token')).toBe('csrf-token-1');
  });

  it('shows the error if undo fails, and the company stays listed', async () => {
    renderApp(<NotMineScreen />, { ...routes([], [excluded(1)]), [`DELETE /v1/companies/${id(1)}/not-mine`]: problem(429, 'rate_limited') });
    await userEvent.click(await screen.findByRole('button', { name: n.undoFor('Examplo 1') }));
    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_MESSAGES.rate_limited);
    expect(screen.getByText('Examplo 1')).toBeTruthy();
  });
});
