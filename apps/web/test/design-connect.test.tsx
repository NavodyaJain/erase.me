// Connect inboxes (stage D, audit group G2; kept differences in ADR 0016: consent before the connect button, "Scan again").
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ConnectScreen } from '@/components/ConnectScreen';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { resetNav } from './navigation';
import { renderApp } from './helpers';

const INBOX = { id: 'inb_1', email: 'asha@example.com', status: 'connected', lastScanAt: '2026-11-20T09:00:00.000Z', connectedAt: '2026-11-01T09:00:00.000Z' };
const SCAN = { id: 'scn_1', inboxId: INBOX.id, status: 'done', progressPct: 100, foundCount: 4, startedAt: null, finishedAt: null, errorCode: null };
const show = async () => {
  resetNav('/connect');
  const r = renderApp(<ConnectScreen />, {
    'GET /v1/inboxes': { body: { inboxes: [INBOX] } },
    [`GET /v1/inboxes/${INBOX.id}/scan`]: { body: { scan: SCAN } },
  });
  await screen.findByText(new RegExp(`${copy.labels.scanStatus.done} · 4 companies`));
  return r;
};
const follows = (earlier: Element, later: Element) => Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('connect, as drawn', () => {
  it('shows each inbox in one compact row: icon, status line and quiet links (G2.2)', async () => {
    const { container } = await show();
    const row = screen.getByText(INBOX.email).closest('.inbox-row') as HTMLElement;
    expect(row.querySelector('.inbox-icon svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(row.querySelector('.inbox-status')?.textContent).toContain(copy.labels.inboxStatus.connected);
    expect(row.querySelector('.inbox-status')?.textContent).toContain('4 companies');
    for (const name of [copy.connect.scanAgain, `${copy.connect.disconnect} ${INBOX.email}`]) {
      expect(screen.getByRole('button', { name }).classList.contains('link-button')).toBe(true);
    }
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('keeps consent before the connect button (G2.3, F1-AC2)', async () => {
    await show();
    const consent = screen.getByRole('heading', { name: copy.consent.title });
    expect(follows(consent, screen.getByRole('button', { name: copy.connect.addAnother }))).toBe(true);
  });

  it('has a short consent panel that still says all four things and that sending is asked for (G2.5)', () => {
    const c = copy.consent;
    const text = [c.read, c.keep, c.later, c.never].map((x) => x.body).join(' ');
    expect(text.length).toBeLessThan(560);
    expect(c.read.body).toMatch(/headers only/i);
    expect(c.read.body).toMatch(/subject/);
    expect(c.read.body).toMatch(/bodies or attachments/);
    expect(c.keep.body).toMatch(/not .*(email text|subject lines)/i);
    expect(c.later.body).toMatch(/allow sending/);
    expect(c.later.body).toMatch(/only after you .*approve/);
    expect(c.later.body).toMatch(/Nothing is sent without your approval/);
    expect(c.never.body).toMatch(/not approved/);
    expect(c.never.body).toMatch(/delete or change/);
  });

  it('puts "See what we found" in the screen’s main action place, full width on a phone (G2.4)', async () => {
    await show();
    const link = screen.getByRole('link', { name: copy.connect.seeWhatWeFound });
    expect(link.closest('.page-head-actions')).not.toBeNull();
    expect(link.closest('.connect-page')).not.toBeNull();
    expect(link.classList.contains('ui-btn-primary')).toBe(true);
    // one primary action: connecting another inbox is secondary once there is something to see
    expect(screen.getByRole('button', { name: copy.connect.addAnother }).classList.contains('ui-btn-secondary')).toBe(true);
  });

  it('lays out inboxes and "How it works" beside the consent on a wide screen, and drops "How it works" on a phone (G2.8, G2.9)', async () => {
    const { container } = await show();
    const grid = container.querySelector('.connect-grid') as HTMLElement;
    expect([...grid.children].map((c) => c.className)).toEqual(['connect-list', 'connect-consent', 'connect-how', 'connect-first only-phone']);
  });

  it('makes connecting the main action while there is no inbox', async () => {
    resetNav('/connect');
    renderApp(<ConnectScreen />, { 'GET /v1/inboxes': { body: { inboxes: [] } } });
    const button = await screen.findByRole('button', { name: copy.connect.add });
    expect(button.classList.contains('ui-btn-primary')).toBe(true);
    expect(screen.queryByRole('link', { name: copy.connect.seeWhatWeFound })).toBeNull();
  });
});
