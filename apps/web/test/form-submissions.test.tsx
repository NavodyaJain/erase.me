// A form the person fills in themselves: the status words, the possible reply to confirm and the 30-day reminder.
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { FormTracking } from '@/components/FormTracking';
import { RequestsList } from '@/components/RequestsList';
import { copy } from '@/copy/en';
import { nextActions } from '@/lib/tracking';
import { findViolations } from './banned';
import { renderApp } from './helpers';

const T = '2026-11-01T09:00:00.000Z';
const item = (over: Record<string, unknown> = {}) => ({
  id: 'req_1', status: 'sent', channel: 'web_form', company: { name: 'Examplo', mustKeep: false }, contactFound: true, outcome: 'no_answer_yet',
  createdAt: T, updatedAt: T, sentAt: T, dueAt: null, replies: { count: 0, automaticCount: 0 }, followup: { state: 'none', canCreate: false },
  possibleReply: false, reminderDue: false, ...over,
});
const view = (over: Record<string, unknown> = {}) => ({ company: { name: 'Examplo' }, possibleReply: { receivedAt: '2026-11-03T09:00:00.000Z', senderDomain: 'examplo.example' }, reminderDue: false, ...over });

describe('a submitted form', () => {
  it('reads "Submitted by you (form)" and counts as waiting', async () => {
    renderApp(<RequestsList />, { 'GET /v1/requests': { body: { requests: [item()] } } });
    expect(await screen.findByText(copy.form.status)).toBeTruthy();
    expect(screen.getByRole('button', { name: `${copy.tracker.filters.waiting} 1` })).toBeTruthy();
  });

  it('shows a possible reply for the person to confirm, with the date it arrived', async () => {
    const { api, container } = renderApp(<FormTracking id="req_1" view={view() as never} />, { 'POST /v1/requests/req_1/possible-reply': { body: {} } });
    expect(screen.getByRole('heading', { name: copy.form.possibleTitle('Examplo') })).toBeTruthy();
    expect(screen.getByText(copy.form.possibleBody('3 Nov 2026', 'examplo.example'))).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
    expect(findViolations(container.textContent ?? '')).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: copy.form.no }));
    await waitFor(() => expect(api.calls('POST /v1/requests/req_1/possible-reply')[0]?.body).toEqual({ isReply: false }));
  });

  it('reminds at 30 days', () => {
    renderApp(<FormTracking id="req_1" view={view({ possibleReply: null, reminderDue: true }) as never} />);
    expect(screen.getByText(copy.form.reminderTitle)).toBeTruthy();
  });

  it('says what to do next once: a possible reply first, and the reminder in place of "follow-up due"', () => {
    const kinds = (r: Record<string, unknown>) => nextActions({ inboxes: [], requests: [item(r)] as never, companies: 0 }).map((a) => a.kind);
    expect(kinds({ possibleReply: true, reminderDue: true })).toEqual(['possible_reply', 'connect']);
    expect(kinds({ reminderDue: true, followup: { state: 'due', canCreate: true } })).toEqual(['form_reminder', 'connect']);
  });
});
