import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newId } from '../../common/ids.js';
import { addDraft, createTestDb, draftRequest, seedUser, type Seed, type TestDb } from '../../../test/db-helper.js';
import { addAdmin, adminSignIn } from '../../../test/admin.js';
import { buildHarness, type Harness } from '../../../test/harness.js';
import { formatMetricsReport, type MetricsReport } from './metrics.service.js';

/**
 * The success measures (roadmap 11.1, PRD section 10). Every timestamp is set by hand, so each measure can be counted
 * on paper. The test clock is 2026-11-22; the range is October 2026.
 */

let t: TestDb;
let h: Harness;

const at = (s: string) => new Date(s);

async function event(requestId: string, type: string, actorType: 'user' | 'system', hash: string | null, when: string, payload: Record<string, unknown> = {}) {
  await t.owner.query(
    'INSERT INTO request_events (id, request_id, type, actor_type, draft_hash, payload, created_at) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)',
    [newId('event'), requestId, type, actorType, hash, JSON.stringify(payload), at(when)],
  );
}

/** Another detected company for the same person, so they can have more than one open request. */
async function anotherCompany(seed: Seed): Promise<Seed> {
  const companyId = newId('company');
  const userCompanyId = newId('userCompany');
  await t.owner.query(
    `INSERT INTO companies (id, slug, name, category, grievance_email, grievance_source, grievance_verified_on, grievance_status, is_fictional)
     VALUES ($1, $2, 'Fictional Co', 'saas', 'privacy@example.com', 'https://example.com/privacy', '2026-01-01', 'verified', true)`,
    [companyId, `fictional-${companyId.slice(-8).toLowerCase()}`],
  );
  await t.owner.query(
    `INSERT INTO user_companies (id, user_id, company_id, inbox_id, first_seen, last_seen, signal_types)
     VALUES ($1, $2, $3, $4, now() - interval '30 days', now(), ARRAY['welcome'])`,
    [userCompanyId, seed.userId, companyId, seed.inboxId],
  );
  return { ...seed, companyId, userCompanyId };
}

/** A request approved at `approvedAt` and sent at `sentAt`, by email unless `form`. */
async function sentRequest(seed: Seed, o: { approvedAt: string; sentAt: string; delivery?: 'real' | 'fake'; form?: boolean }) {
  const d = await draftRequest(t.owner, seed);
  await t.owner.query("UPDATE request_drafts SET created_at = $2::timestamptz - interval '1 minute' WHERE request_id = $1", [d.requestId, at(o.approvedAt)]);
  await event(d.requestId, 'approved', 'user', d.hash, o.approvedAt);
  await t.owner.query(
    o.form
      ? `UPDATE requests SET status = 'sent', channel = 'web_form', sent_at = $2, due_at = $2::timestamptz + interval '30 days' WHERE id = $1`
      : `UPDATE requests SET status = 'sent', thread_id = 'thread-1', sent_at = $2, due_at = $2::timestamptz + interval '30 days' WHERE id = $1`,
    [d.requestId, at(o.sentAt)],
  );
  if (o.form) await event(d.requestId, 'submitted', 'user', d.hash, o.sentAt, { version: 1 });
  else await event(d.requestId, 'sent', 'system', d.hash, o.sentAt, { delivery: o.delivery ?? 'real' });
  return d;
}

const reply = (requestId: string, receivedAt: string, automatic = false) =>
  t.owner.query(
    `INSERT INTO request_replies (id, request_id, gmail_message_id, received_at, sender_match, automatic) VALUES ($1, $2, $3, $4, 'company', $5)`,
    [newId('reply'), requestId, `msg-${Math.random().toString(36).slice(2, 10)}`, at(receivedAt), automatic],
  );

async function person(label: string, createdAt: string, connectedAt: string | null): Promise<Seed> {
  const seed = await seedUser(t.owner, label);
  await t.owner.query('UPDATE users SET created_at = $2 WHERE id = $1', [seed.userId, at(createdAt)]);
  if (connectedAt) {
    await t.owner.query('UPDATE inboxes SET connected_at = $2 WHERE id = $1', [seed.inboxId, at(connectedAt)]);
  } else {
    await t.owner.query('DELETE FROM user_companies WHERE id = $1', [seed.userCompanyId]);
    await t.owner.query('DELETE FROM inboxes WHERE id = $1', [seed.inboxId]);
  }
  return seed;
}

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t);

  // A signs up, connects, and sends three requests.
  const a = await person('a', '2026-10-02T09:00:00Z', '2026-10-02T10:00:00Z');
  const a1 = await sentRequest(a, { approvedAt: '2026-10-02T10:19:00Z', sentAt: '2026-10-02T10:20:00Z' }); // first send: 20 minutes
  await event(a1.requestId, 'edited', 'user', a1.hash, '2026-10-02T10:15:00Z', { version: 1 });
  await reply(a1.requestId, '2026-10-10T08:00:00Z'); // a person answered within 30 days
  await event(a1.requestId, 'outcome_set', 'user', null, '2026-10-11T08:00:00Z', { from: 'reply_received', to: 'replied_deleted', outcome: 'confirmed_erased' });

  const a2 = await sentRequest(await anotherCompany(a), { approvedAt: '2026-10-05T09:00:00Z', sentAt: '2026-10-05T09:05:00Z', delivery: 'fake' });
  await event(a2.requestId, 'edited', 'user', a2.hash, '2026-10-06T09:00:00Z', { version: 2 }); // after the send: not counted
  await reply(a2.requestId, '2026-10-06T08:00:00Z', true); // automatic only
  await event(a2.requestId, 'outcome_set', 'user', null, '2026-10-20T08:00:00Z', { from: 'sent', to: 'replied_refused', outcome: 'refused' });
  await event(a2.requestId, 'reply_label', 'user', null, '2026-10-21T08:00:00Z', { from: 'replied_refused', to: 'no_reply', outcome: 'no_answer_yet' }); // taken back

  const a3 = await sentRequest(await anotherCompany(a), { approvedAt: '2026-10-28T09:00:00Z', sentAt: '2026-10-28T09:30:00Z', form: true }); // 30 days not over on 11-22
  await event(a3.requestId, 'outcome_set', 'user', null, '2026-11-01T08:00:00Z', { from: 'sent', to: 'replied_info_requested', outcome: 'needs_more_info' });

  // B sends one request whose sent text is not the one approved, and it bounces.
  const b = await person('b', '2026-10-03T08:00:00Z', '2026-10-03T09:00:00Z');
  const b1 = await sentRequest(b, { approvedAt: '2026-10-03T09:05:00Z', sentAt: '2026-10-03T09:10:00Z' }); // 10 minutes
  const changed = await addDraft(t.owner, b1.requestId, 2, 'second draft');
  await t.owner.query("UPDATE request_events SET draft_hash = $2 WHERE request_id = $1 AND type = 'sent'", [b1.requestId, changed]);
  await event(b1.requestId, 'edited', 'user', changed, '2026-10-03T09:07:00Z', { version: 2 });
  await t.owner.query("UPDATE requests SET status = 'bounced' WHERE id = $1", [b1.requestId]);

  // C signs up and never connects.
  await person('c', '2026-10-04T08:00:00Z', null);

  // D signed up in September and sent a first request then; their October request is answered too late.
  const d = await person('d', '2026-09-15T08:00:00Z', '2026-09-15T09:00:00Z');
  await sentRequest(d, { approvedAt: '2026-09-20T08:00:00Z', sentAt: '2026-09-20T09:00:00Z' });
  const d2 = await sentRequest(await anotherCompany(d), { approvedAt: '2026-10-06T08:00:00Z', sentAt: '2026-10-06T09:00:00Z' });
  await event(d2.requestId, 'edited', 'user', d2.hash, '2026-10-06T08:30:00Z', { followup: 1, version: 2 }); // a follow-up edit
  await reply(d2.requestId, '2026-11-10T08:00:00Z'); // 35 days later

  // E sends in November: outside the range.
  const e = await person('e', '2026-11-02T08:00:00Z', '2026-11-02T09:00:00Z');
  await sentRequest(e, { approvedAt: '2026-11-05T08:00:00Z', sentAt: '2026-11-05T09:00:00Z' });
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});

describe('the success measures', () => {
  let report: MetricsReport;
  let o: { cookie: string; adminId: string };

  beforeAll(async () => {
    await addAdmin(t.owner, 'metrics-owner@example.com');
    o = await adminSignIn(h, { email: 'metrics-owner@example.com', sub: 'g-metrics-owner', name: 'Owner' });
    const res = await h.app.inject({ method: 'GET', url: '/v1/admin/metrics?from=2026-10-01&to=2026-10-31', headers: { cookie: o.cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    report = res.json<MetricsReport>();
  });

  it('counts each measure as PRD section 10 defines it', () => {
    expect(report.generatedAt).toBe(h.clock.now.toISOString());
    expect(report).toMatchObject({
      from: '2026-10-01',
      to: '2026-10-31',
      activation: { signedUp: 3, connectedGmail: 2, share: 0.6667 },
      timeToFirstRequest: { people: 2, medianMinutes: 15 },
      requestsPerUser: { requestsSent: 5, people: 3, average: 1.67 },
      replyRate: { requests: 3, replied: 1, share: 0.3333 },
      reportedErasureRate: { reported: 2, confirmedErased: 1, share: 0.5 },
      approvalBeforeSend: { requestsSent: 5, approvedFirst: 4, share: 0.8 },
      draftEditRate: { requestsSent: 5, edited: 2, share: 0.4 },
      sentByFakeSender: 1,
    });
  });

  it('holds numbers only, never a person, an address or an id', () => {
    const text = JSON.stringify(report);
    expect(text).not.toMatch(/@|usr_|req_|Test user|Fictional/);
  });

  it('records the look with its range', async () => {
    const { rows } = await t.owner.query<{ actor_id: string; reason: string }>("SELECT actor_id, reason FROM audit_log WHERE action = 'admin.metrics.viewed' ORDER BY id");
    expect(rows.at(-1)).toEqual({ actor_id: o.adminId, reason: '2026-10-01 to 2026-10-31' });
  });

  it('answers with nothing to count yet for an empty range', async () => {
    const res = await h.app.inject({ method: 'GET', url: '/v1/admin/metrics?from=2025-01-01&to=2025-01-31', headers: { cookie: o.cookie } });
    expect(res.json()).toMatchObject({
      activation: { signedUp: 0, connectedGmail: 0, share: null },
      timeToFirstRequest: { people: 0, medianMinutes: null },
      requestsPerUser: { average: null },
      approvalBeforeSend: { share: null },
    });
  });

  it('covers the 30 days up to today by default, and at most 366 days', async () => {
    const get = (q: string) => h.app.inject({ method: 'GET', url: `/v1/admin/metrics${q}`, headers: { cookie: o.cookie } });
    expect((await get('')).json()).toMatchObject({ from: '2026-10-24', to: '2026-11-22' });
    expect((await get('?from=2025-01-01&to=2026-01-02')).json()).toMatchObject({ code: 'validation_failed' }); // 367 days
    expect((await get('?from=2025-01-01&to=2026-01-01')).statusCode).toBe(200); // 366 days
    expect((await get('?from=2025-11-21')).json()).toMatchObject({ code: 'validation_failed' }); // `to` is today, 2026-11-22
    expect((await get('?from=2025-11-22')).statusCode).toBe(200);
    expect((await get('?from=2026-10-31&to=2026-10-01')).json()).toMatchObject({ code: 'validation_failed' });
    expect((await get('?days=7')).json()).toMatchObject({ code: 'validation_failed' });
  });

  it('is for owners only', async () => {
    await addAdmin(t.owner, 'metrics-support@example.com', 'support');
    const s = await adminSignIn(h, { email: 'metrics-support@example.com', sub: 'g-metrics-support', name: 'Support' });
    expect((await h.app.inject({ method: 'GET', url: '/v1/admin/metrics', headers: { cookie: s.cookie } })).json()).toMatchObject({ code: 'forbidden' });
  });

  it('prints as a table for the command line', () => {
    const text = formatMetricsReport(report);
    expect(text).toContain('# Erase.me success measures, 2026-10-01 to 2026-10-31 (UTC)');
    expect(text).toContain('| Activation | 2 of 3 people who signed up connected a Gmail | 66.7% | 60% or more |');
    expect(text).toContain('| Time to first request | 2 people sent their first request | 15 min median | 15 min median or less |');
    expect(text).toContain('| Approval before send | 4 of 5 requests had the person’s approval of that exact text first | 80% | 100% |');
    expect(text).toContain('1 of the requests were sent by the fake sender');
    expect(formatMetricsReport({ ...report, activation: { signedUp: 0, connectedGmail: 0, share: null }, sentByFakeSender: 0 })).not.toContain('fake sender');
  });
});
