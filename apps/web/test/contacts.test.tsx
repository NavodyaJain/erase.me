// Contacts and receipts from real data (roadmap 1.9). Fictional companies only.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CompanyScreen } from '@/components/CompanyScreen';
import { ContactSource } from '@/components/ContactSource';
import { PaidPlans } from '@/components/PaidPlans';
import { copy } from '@/copy/en';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const contact = { channel: 'email', email: 'privacy@example.com', formUrl: null, sourceUrl: 'https://example.com/privacy', foundOn: '2026-11-02', reviewed: false, dueForCheck: false };
const company = (over: Record<string, unknown> = {}) => ({
  id: 'ucm_1', company: 'Examplo 1', domain: 'examplo1.example', firstSeen: '2025-01-01', lastSeen: '2026-11-01', signals: ['receipt'],
  confidence: 'high', mustKeep: false, category: 'saas', selfServeUrl: null, kept: false, activity: null, openRequest: null, contact, ...over,
});
const show = (c: Record<string, unknown>) => renderApp(<CompanyScreen id="ucm_1" />, { 'GET /v1/companies': { body: { companies: [c], excluded: [] } } });

describe('a company and its contact', () => {
  it('shows an unchecked contact with its source page and the day it was found', async () => {
    const { container } = show(company());
    expect(await screen.findByText(copy.contact.unreviewed)).toBeTruthy();
    expect(screen.getByRole('link', { name: copy.contact.sourcePage }).getAttribute('href')).toBe('https://example.com/privacy');
    expect(screen.getByText('2 Nov 2026')).toBeTruthy();
    expect(screen.getByText(copy.contact.unreviewedNote)).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
  });

  it('says there is no contact yet, and offers no draft', async () => {
    show(company({ contact: null }));
    expect(await screen.findByText(copy.contact.noneTitle)).toBeTruthy();
    expect(screen.queryByRole('button', { name: copy.contact.createDraft })).toBeNull();
  });

  it('puts the source under a draft', () => {
    renderApp(<ContactSource sourceUrl="https://example.com/privacy" foundOn="2026-11-02" reviewed dueForCheck />);
    expect(screen.getByText(copy.contact.foundOn('2 Nov 2026'))).toBeTruthy();
    expect(screen.getByText(copy.contact.dueForCheck)).toBeTruthy();
  });
});

describe('companies that sent receipts', () => {
  it('lists only them, as a possible paid plan with no amount', () => {
    const { container } = renderApp(<PaidPlans companies={[company(), company({ id: 'ucm_2', company: 'Examplo 2', signals: ['welcome'] })] as never} />);
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.textContent).toContain(copy.overview.paid.status);
    expect(rows[0]?.textContent).toContain(copy.overview.cards.notAvailable);
    expect(container.textContent).not.toContain('₹');
  });
});
