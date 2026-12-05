// The overview and the side bar's inbox list (stage D, audit groups G3 and G1.4; four figures kept, ADR 0016).
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { AppShell } from '@/components/AppShell';
import { OverviewScreen } from '@/components/OverviewScreen';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { resetNav } from './navigation';
import { problem, renderApp } from './helpers';

const inbox = (n: number, status = 'connected') => ({ id: `inb_${n}`, email: `asha${n}@example.com`, status, lastScanAt: '2026-11-20T09:00:00.000Z', connectedAt: '2026-11-01T09:00:00.000Z' });
const inboxes = (...list: ReturnType<typeof inbox>[]) => ({ 'GET /v1/inboxes': { body: { inboxes: list } } });

describe('the four figures (G3.2, G3.4)', () => {
  it('are one compact set, in the board’s order', async () => {
    const { container } = renderApp(<OverviewScreen />, inboxes(inbox(1)));
    await screen.findByLabelText(copy.overview.cards.control);
    const set = container.querySelector('.figures') as HTMLElement;
    expect([...set.children].map((c) => c.getAttribute('aria-label'))).toEqual([copy.overview.cards.companies, copy.overview.cards.money, copy.overview.cards.risk, copy.overview.cards.control]);
  });
});

describe('"Do this next" (G3.6)', () => {
  it('counts the actions and gives each an icon and, where there is somewhere to go, a button', async () => {
    const { container } = renderApp(<OverviewScreen />, { ...inboxes(inbox(1, 'error')), 'GET /v1/requests': { body: { requests: [] } } });
    await screen.findByText(copy.overview.next.reconnect(1));
    // The rows with real actions; the sample rows of unbuilt features carry their label.
    const items = [...container.querySelectorAll('.next-row')].filter((row) => !row.querySelector('.sample-label'));
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.querySelector('.next-icon svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText(copy.overview.next.count(items.length))).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByRole('link', { name: copy.overview.next.reconnectAction }).getAttribute('href')).toBe('/connect');
    expect(copy.overview.next.count(1)).toBe('1 action');
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });
});

describe('the side bar’s inboxes (G1.4)', () => {
  const side = () => screen.getByRole('group', { name: copy.nav.inboxList });

  it('lists connected inboxes with their state in words, and links to Connect to add one', async () => {
    resetNav('/overview');
    const { container } = renderApp(<AppShell>content</AppShell>, inboxes(inbox(1), inbox(2, 'error'), inbox(3, 'disconnected')));
    await screen.findByText('asha1@example.com');
    expect(within(side()).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      `asha1@example.com ${copy.labels.inboxStatus.connected}`,
      `asha2@example.com ${copy.labels.inboxStatus.error}`,
    ]);
    // It leads to the Connect screen, where what is read is shown before Google (F1-AC2). It never starts Google itself.
    expect(within(side()).getByRole('link', { name: copy.nav.addInbox }).getAttribute('href')).toBe('/connect');
    expect(within(side()).queryByRole('button')).toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('offers to connect the first inbox when there is none', async () => {
    resetNav('/overview');
    renderApp(<AppShell>content</AppShell>, inboxes());
    expect((await screen.findByRole('link', { name: copy.nav.addFirstInbox })).getAttribute('href')).toBe('/connect');
  });

  it('is absent, and asks for nothing, while deletion is pending', async () => {
    resetNav('/your-data');
    const { api } = renderApp(<AppShell>content</AppShell>, {
      'GET /v1/me/deletion': { body: { status: 'deleting', requestedAt: '2026-11-29T00:00:00.000Z', deleteAfter: '2026-12-06T00:00:00.000Z', canUndo: true, googleAccess: { notRevoked: 0 } } },
    });
    await waitFor(() => expect(screen.queryByRole('link', { name: copy.nav.requests })).toBeNull());
    expect(screen.queryByRole('group', { name: copy.nav.inboxList })).toBeNull();
    expect(api.calls('GET /v1/inboxes')).toHaveLength(0);
  });

  it('shows nothing rather than an error when the list cannot be read', async () => {
    resetNav('/overview');
    renderApp(<AppShell>content</AppShell>, { 'GET /v1/inboxes': problem(503, 'not_ready') });
    await screen.findByRole('link', { name: copy.nav.requests });
    expect(screen.queryByRole('group', { name: copy.nav.inboxList })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
