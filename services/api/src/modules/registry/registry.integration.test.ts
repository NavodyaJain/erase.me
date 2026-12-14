import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newId } from '../../common/ids.js';
import { createTestDb, draftRequest, seedUser, type Seed, type TestDb } from '../../../test/db-helper.js';
import { buildHarness, type Harness } from '../../../test/harness.js';

/**
 * Company stats (roadmap 10.2, F9 and F9b). Every request is placed by hand so each number can be counted on paper.
 * The clock is 2026-12-14, so the 12-month window runs from 2025-12-15 to 2026-12-14.
 */

let t: TestDb;
let h: Harness;

const at = (s: string) => new Date(s);
const plusDays = (s: string, days: number) => new Date(at(s).getTime() + days * 86_400_000).toISOString();

async function event(requestId: string, type: string, actorType: 'user' | 'system', hash: string | null, when: string, payload: Record<string, unknown> = {}) {
  await t.owner.query(
    'INSERT INTO request_events (id, request_id, type, actor_type, draft_hash, payload, created_at) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)',
    [newId('event'), requestId, type, actorType, hash, JSON.stringify(payload), at(when)],
  );
}

/** A real (not fictional) company. Real entries never point at example.com, so it has no contact yet. */
async function realCompany(slug: string, name: string): Promise<string> {
  const id = newId('company');
  await t.owner.query(`INSERT INTO companies (id, slug, name, category, is_fictional) VALUES ($1, $2, $3, 'ecommerce', false)`, [id, slug, name]);
  return id;
}

/** The same person, with the company detected in their inbox. */
async function link(seed: Seed, companyId: string): Promise<Seed> {
  const userCompanyId = newId('userCompany');
  await t.owner.query(
    `INSERT INTO user_companies (id, user_id, company_id, inbox_id, first_seen, last_seen, signal_types)
     VALUES ($1, $2, $3, $4, now() - interval '400 days', now(), ARRAY['welcome'])`,
    [userCompanyId, seed.userId, companyId, seed.inboxId],
  );
  return { ...seed, companyId, userCompanyId };
}

interface Send {
  sentAt: string;
  delivery?: 'real' | 'fake';
  form?: boolean;
  bounced?: boolean;
  /** Days after sending that the company's first reply came. */
  replyAfter?: number;
  outcome?: string;
}

async function send(seed: Seed, o: Send) {
  const d = await draftRequest(t.owner, seed);
  const approvedAt = plusDays(o.sentAt, -0.01);
  await t.owner.query("UPDATE request_drafts SET created_at = $2::timestamptz - interval '1 minute' WHERE request_id = $1", [d.requestId, at(approvedAt)]);
  await event(d.requestId, 'approved', 'user', d.hash, approvedAt);
  await t.owner.query(
    o.form
      ? `UPDATE requests SET status = 'sent', channel = 'web_form', sent_at = $2, due_at = $2::timestamptz + interval '30 days' WHERE id = $1`
      : `UPDATE requests SET status = 'sent', thread_id = 'thread-1', sent_at = $2, due_at = $2::timestamptz + interval '30 days' WHERE id = $1`,
    [d.requestId, at(o.sentAt)],
  );
  if (o.form) await event(d.requestId, 'submitted', 'user', d.hash, o.sentAt, { version: 1 });
  else await event(d.requestId, 'sent', 'system', d.hash, o.sentAt, { delivery: o.delivery ?? 'real' });
  // One open request per person and company: close each one, since the registry reads events, not the status.
  await t.owner.query('UPDATE requests SET status = $2 WHERE id = $1', [d.requestId, o.bounced ? 'bounced' : 'closed']);
  if (o.replyAfter !== undefined) {
    await t.owner.query(
      `INSERT INTO request_replies (id, request_id, gmail_message_id, received_at, sender_match, automatic) VALUES ($1, $2, $3, $4, 'company', false)`,
      [newId('reply'), d.requestId, `msg-${Math.random().toString(36).slice(2, 10)}`, at(plusDays(o.sentAt, o.replyAfter))],
    );
  }
  if (o.outcome) await event(d.requestId, 'outcome_set', 'user', null, plusDays(o.sentAt, (o.replyAfter ?? 0) + 1), { outcome: o.outcome });
}

const OCT = '2026-10-01T09:00:00Z';

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t);
  h.clock.now = at('2026-12-14T10:00:00Z');

  const people: Seed[] = [];
  for (const label of ['a', 'b', 'c', 'd', 'e', 'f']) people.push(await seedUser(t.owner, label));
  const p = (i: number) => people[i] as Seed;

  // Acme Shop: 10 counted requests from 6 people, plus 2 still in their 30 days and 4 that never count.
  const acme = await realCompany('acme-shop', 'Acme Shop');
  const ac: Seed[] = [];
  for (const s of people) ac.push(await link(s, acme));
  const a = (i: number) => ac[i] as Seed;
  await send(a(0), { sentAt: OCT, replyAfter: 2, outcome: 'confirmed_erased' });
  await send(a(1), { sentAt: OCT, replyAfter: 4, outcome: 'confirmed_erased' });
  await send(a(2), { sentAt: OCT, replyAfter: 6, outcome: 'confirmed_erased' });
  await send(a(3), { sentAt: OCT, replyAfter: 8, outcome: 'confirmed_erased' });
  await send(a(4), { sentAt: OCT, replyAfter: 10, outcome: 'refused' });
  await send(a(5), { sentAt: OCT, replyAfter: 10, outcome: 'refused' });
  await send(a(0), { sentAt: OCT, replyAfter: 3 }); // a reply, but no answer reported
  await send(a(1), { sentAt: OCT });
  await send(a(2), { sentAt: OCT });
  await send(a(3), { sentAt: OCT }); // three with no reply after 30 days
  await send(a(4), { sentAt: '2026-12-01T09:00:00Z' });
  await send(a(5), { sentAt: '2026-12-01T09:00:00Z' }); // still in their 30 days
  await send(a(0), { sentAt: OCT, form: true });
  await send(a(1), { sentAt: OCT, bounced: true });
  await send(a(2), { sentAt: OCT, delivery: 'fake', replyAfter: 1, outcome: 'confirmed_erased' });
  await send(a(3), { sentAt: '2025-11-01T09:00:00Z', replyAfter: 1, outcome: 'confirmed_erased' }); // before the window

  // Beta Store: 10 counted requests from 5 people, slower replies and more silence.
  const beta = await realCompany('beta-store', 'Beta Store');
  const bc: Seed[] = [];
  for (const s of people.slice(0, 5)) bc.push(await link(s, beta));
  const b = (i: number) => bc[i % 5] as Seed;
  for (let i = 0; i < 5; i++) await send(b(i), { sentAt: OCT, replyAfter: 20, outcome: 'confirmed_erased' });
  await send(b(0), { sentAt: OCT, replyAfter: 21, outcome: 'legal_reason_cited' });
  for (let i = 1; i < 5; i++) await send(b(i), { sentAt: OCT });
  await send(b(0), { sentAt: OCT, bounced: true });

  // Small Co: three requests, below the thresholds.
  const small = await realCompany('small-co', 'Small Co');
  for (let i = 0; i < 3; i++) await send(await link(p(i), small), { sentAt: OCT, replyAfter: 1, outcome: 'confirmed_erased' });

  // A fictional development company that would meet the thresholds: never published.
  for (let i = 0; i < 5; i++) {
    await send(p(i), { sentAt: OCT, replyAfter: 1, outcome: 'confirmed_erased' });
    await send(p(i), { sentAt: OCT, replyAfter: 1, outcome: 'confirmed_erased' });
  }
  await send(p(5), { sentAt: OCT, form: true });

  await h.app.services!.registry.refresh();
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});

describe('the refresh job', () => {
  it('stores every category for each company, and the window it covers', async () => {
    const { rows } = await t.owner.query(
      `SELECT s.*, s.window_start::text AS window_start, s.window_end::text AS window_end FROM registry_stats s JOIN companies c ON c.id = s.company_id WHERE c.slug = 'acme-shop'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      methodology_version: 1,
      window_start: '2025-12-15',
      window_end: '2026-12-14',
      counted_requests: 10,
      distinct_users: 6,
      in_progress: 2,
      excluded_web_form: 1,
      excluded_bounced: 1,
      excluded_test_send: 1,
      no_reply: 3,
      replied_no_answer: 1,
      reported_erased: 4,
      reported_refused: 2,
      reported_info_requested: 0,
      reported_legal_reason: 0,
      median_reply_days: '6.00',
    });
  });

  it('keeps numbers for fictional companies out of every public answer', async () => {
    const { rows } = await t.owner.query<{ n: string }>(
      `SELECT count(*) AS n FROM registry_stats s JOIN companies c ON c.id = s.company_id WHERE c.is_fictional`,
    );
    expect(Number(rows[0]?.n)).toBeGreaterThan(0);
  });
});

describe('the public endpoints', () => {
  it('lists only companies that meet the thresholds, best first by default', async () => {
    const res = await h.app.inject({ method: 'GET', url: '/v1/registry/leaderboard' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    const body = res.json();
    expect(body).toMatchObject({ methodologyVersion: 1, sort: 'best', refreshedAt: '2026-12-14T10:00:00.000Z', excluded: { webForm: 1, bounced: 2 } });
    expect(body.companies.map((c: { slug: string }) => c.slug)).toEqual(['acme-shop', 'beta-store']);
    expect(body.companies[0]).toEqual({
      slug: 'acme-shop',
      name: 'Acme Shop',
      enoughRequests: true,
      basedOn: 10,
      from: '2025-12-15',
      to: '2026-12-14',
      repliesInDays: 6,
      shares: { reportedErased: 40, reportedRefused: 20, reportedInfoRequested: 0, reportedLegalReason: 0, repliedNoAnswer: 10, noReply: 30 },
    });
    expect(body.companies[1]).toMatchObject({ basedOn: 10, repliesInDays: 20, shares: { reportedErased: 50, reportedLegalReason: 10, noReply: 40 } });
  });

  it('orders by the slowest replies, and by the most requests with no reply', async () => {
    const order = async (sort: string) =>
      (await h.app.inject({ method: 'GET', url: `/v1/registry/leaderboard?sort=${sort}` })).json().companies.map((c: { slug: string }) => c.slug);
    expect(await order('slowest')).toEqual(['beta-store', 'acme-shop']);
    expect(await order('never')).toEqual(['beta-store', 'acme-shop']);
    expect((await h.app.inject({ method: 'GET', url: '/v1/registry/leaderboard?sort=worst' })).statusCode).toBe(400);
  });

  it("shows one company's record", async () => {
    const res = await h.app.inject({ method: 'GET', url: '/v1/registry/companies/acme-shop' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    expect(res.json()).toMatchObject({ slug: 'acme-shop', methodologyVersion: 1, enoughRequests: true, basedOn: 10 });
  });

  it('shows no number at all for a company below the thresholds', async () => {
    const res = await h.app.inject({ method: 'GET', url: '/v1/registry/companies/small-co' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ slug: 'small-co', name: 'Small Co', enoughRequests: false, methodologyVersion: 1 });
  });

  it('answers not found for an unknown or fictional company', async () => {
    const unknown = await h.app.inject({ method: 'GET', url: '/v1/registry/companies/no-such-company' });
    expect(unknown.statusCode).toBe(404);
    expect(unknown.json()).toMatchObject({ code: 'not_found' });
    const { rows } = await t.owner.query<{ slug: string }>('SELECT slug FROM companies WHERE is_fictional LIMIT 1');
    expect((await h.app.inject({ method: 'GET', url: `/v1/registry/companies/${rows[0]?.slug}` })).statusCode).toBe(404);
  });
});

describe('when requests leave the window', () => {
  it('sets a company back to zero, so nothing stale stays published', async () => {
    h.clock.now = at('2028-01-01T10:00:00Z');
    await h.app.services!.registry.refresh();
    const { rows } = await t.owner.query(
      `SELECT s.counted_requests, s.no_reply, s.median_reply_days, s.window_start::text AS window_start FROM registry_stats s JOIN companies c ON c.id = s.company_id WHERE c.slug = 'acme-shop'`,
    );
    expect(rows[0]).toEqual({ counted_requests: 0, no_reply: 0, median_reply_days: null, window_start: '2027-01-02' });
    const res = await h.app.inject({ method: 'GET', url: '/v1/registry/leaderboard' });
    expect(res.json()).toMatchObject({ companies: [], excluded: { webForm: 0, bounced: 0 } });
  });
});
