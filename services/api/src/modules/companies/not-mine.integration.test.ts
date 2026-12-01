// "Not mine" (F2-AC3): the company leaves the person's list, what was not sent stops, what was sent stays, and nothing
// is ever sent because of it. All data is fictional.
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { actorFactory, type Actor, type SeedOptions } from '../../../test/actors.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { authed, buildHarness, type Harness, type Session } from '../../../test/harness.js';
import { newId } from '../../common/ids.js';
import { createDb, type DbHandle } from '../../db/client.js';
import { FakeGmailSender, SenderOutcomeUnknownError } from '../requests/sender.js';
import { createTrackerRepository } from '../tracker/tracker.repository.js';

const DAY = 24 * 60 * 60 * 1000;
const BASE = new Date('2026-11-22T10:00:00Z');

let t: TestDb;
let h: Harness;
let appDb: DbHandle;
const sender = new FakeGmailSender(true);
const actor = actorFactory(() => t);

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t, { sender: { kind: 'ready', sender } });
  appDb = createDb(t.appUrl, () => undefined);
});
afterAll(async () => {
  await appDb.close();
  await h.app.close();
  await t.drop();
});
beforeEach(() => {
  h.clock.now = new Date(BASE);
  sender.calls = 0;
  sender.messages.length = 0;
  sender.beforeSend = undefined;
});

// ---------- helpers ----------

interface Company {
  id: string;
  company: string;
  kept: boolean;
  openRequest: { id: string; status: string } | null;
}
interface Excluded {
  id: string;
  company: string;
  domain: string;
  markedAt: string;
}
interface View {
  request: { id: string; status: string };
  draft: { hash: string; subject: string; body: string };
  events: Array<{ type: string; actor: string; payload: Record<string, unknown> }>;
  followup: { state: string; dueAt: string | null; canCreate: boolean; approved: boolean; draft: { version: number; hash: string; subject: string; body: string } | null; blockers: Array<{ code: string }> };
}

const key = () => `key-${randomBytes(8).toString('hex')}`;
const post = (s: Session, url: string, payload?: object) => h.app.inject({ method: 'POST', url, headers: authed(s), ...(payload ? { payload } : {}) });
const mark = (s: Session, id: string) => h.app.inject({ method: 'PUT', url: `/v1/companies/${id}/not-mine`, headers: authed(s) });
const undo = (s: Session, id: string) => h.app.inject({ method: 'DELETE', url: `/v1/companies/${id}/not-mine`, headers: authed(s) });
const keep = (s: Session, id: string) => h.app.inject({ method: 'PUT', url: `/v1/companies/${id}/keep`, headers: authed(s) });
const lists = async (s: Session) => (await h.app.inject({ method: 'GET', url: '/v1/companies', headers: { cookie: s.cookie } })).json<{ companies: Company[]; excluded: Excluded[] }>();
const create = (s: Session, id: string) => post(s, '/v1/requests/drafts', { userCompanyIds: [id] });
const get = async (s: Session, id: string) => (await h.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: s.cookie } })).json<View>();
const edit = (s: Session, path: string, d: { hash: string; subject: string; body: string }) =>
  h.app.inject({ method: 'PATCH', url: path, headers: authed(s), payload: { baseHash: d.hash, subject: d.subject, body: d.body.split('\n').filter((l) => !l.startsWith('[OPEN')).join('\n') } });
const send = (s: Session, id: string, path = 'send') => h.app.inject({ method: 'POST', url: `/v1/requests/${id}/${path}`, headers: { ...authed(s), 'idempotency-key': key() } });
const row = async <T extends object>(sql: string, id: string) => (await t.owner.query<T>(sql, [id])).rows;
const statusOf = async (id: string) => (await row<{ status: string }>('SELECT status FROM requests WHERE id = $1', id))[0]?.status;
const followups = (id: string) => row<{ sequence: number; status: string; approved_hash: string | null }>('SELECT sequence, status, approved_hash FROM request_followups WHERE request_id = $1 ORDER BY sequence', id);
const audit = (id: string) => row<{ action: string; actor_id: string; metadata: unknown }>('SELECT action, actor_id, to_jsonb(audit_log) AS metadata FROM audit_log WHERE target_id = $1 ORDER BY at, id', id);

async function drafted(a: Actor, o: SeedOptions = {}) {
  const c = await a.seed(o);
  const id = (await create(a.s, c.ucId)).json<{ results: Array<{ requestId: string }> }>().results[0]?.requestId as string;
  const v = await get(a.s, id);
  const edited = (await edit(a.s, `/v1/requests/${id}/draft`, v.draft)).json<View>();
  return { ...c, id, hash: edited.draft.hash };
}
async function approved(a: Actor, o: SeedOptions = {}) {
  const r = await drafted(a, o);
  expect((await post(a.s, `/v1/requests/${r.id}/approve`, { draftHash: r.hash })).statusCode).toBe(200);
  return r;
}
async function sent(a: Actor) {
  const r = await approved(a);
  expect((await send(a.s, r.id)).statusCode).toBe(200);
  return r;
}
const advance = async (days: number) => {
  h.clock.now = new Date(h.clock.now.getTime() + days * DAY);
  await t.owner.query(`UPDATE sessions SET expires_at = '2100-01-01T00:00:00Z' WHERE revoked_at IS NULL`);
};
/** A sent request whose follow-up is drafted and approved, not sent. */
async function followupApproved(a: Actor) {
  const r = await sent(a);
  await advance(31);
  expect((await post(a.s, `/v1/requests/${r.id}/followup`)).statusCode).toBe(200);
  const draft = (await get(a.s, r.id)).followup.draft as NonNullable<View['followup']['draft']>;
  const fresh = (await edit(a.s, `/v1/requests/${r.id}/followup/draft`, draft)).json<View>().followup.draft as NonNullable<View['followup']['draft']>;
  expect((await post(a.s, `/v1/requests/${r.id}/followup/approve`, { draftHash: fresh.hash })).statusCode).toBe(200);
  return { ...r, followupHash: fresh.hash };
}

// ---------- the list ----------

describe('marking and undoing', () => {
  it('moves the company from the list to "excluded", clears "keep", and undo brings it back', async () => {
    const a = await actor(h, 'nm1');
    const c = await a.seed({ name: 'Ticket Sample' });
    const other = await a.seed({ name: 'Other Sample' });
    await keep(a.s, c.ucId);

    const res = await mark(a.s, c.ucId);
    expect(res.statusCode).toBe(200);
    const marked = res.json<{ company: Excluded }>().company;
    expect(marked).toMatchObject({ id: c.ucId, company: 'Ticket Sample' });
    expect(Object.keys(marked).sort()).toEqual(['company', 'domain', 'id', 'markedAt']);
    let now = await lists(a.s);
    expect(now.companies.map((x) => x.id)).toEqual([other.ucId]);
    expect(now.excluded).toEqual([marked]);

    const back = await undo(a.s, c.ucId);
    expect(back.statusCode).toBe(200);
    expect(back.json<{ company: Company }>().company).toMatchObject({ id: c.ucId, kept: false });
    now = await lists(a.s);
    expect(now.companies.map((x) => x.id).sort()).toEqual([c.ucId, other.ucId].sort());
    expect(now.excluded).toEqual([]);
  });

  it('is idempotent, keeps the time it was first marked, and records IDs only, once per change', async () => {
    const a = await actor(h, 'nm2');
    const c = await a.seed({ name: 'Twice Sample' });
    const first = (await mark(a.s, c.ucId)).json<{ company: Excluded }>().company;
    const second = (await mark(a.s, c.ucId)).json<{ company: Excluded }>().company;
    expect(second.markedAt).toBe(first.markedAt);
    await undo(a.s, c.ucId);
    expect((await undo(a.s, c.ucId)).statusCode).toBe(200);
    const entries = await audit(c.ucId);
    expect(entries.map((e) => [e.action, e.actor_id])).toEqual([
      ['company.not_mine_set', a.s.userId],
      ['company.not_mine_cleared', a.s.userId],
    ]);
    expect(JSON.stringify(entries)).not.toMatch(/Twice Sample|@/);
  });

  it('answers 404 for another person’s company and changes nothing', async () => {
    const owner = await actor(h, 'nm3');
    const intruder = await actor(h, 'nm4');
    const r = await drafted(owner);
    expect((await mark(intruder.s, r.ucId)).statusCode).toBe(404);
    expect(await statusOf(r.id)).toBe('drafted');
    expect((await lists(owner.s)).excluded).toEqual([]);
    await mark(owner.s, r.ucId);
    expect((await undo(intruder.s, r.ucId)).statusCode).toBe(404);
    expect((await lists(owner.s)).excluded).toHaveLength(1);
    expect((await lists(intruder.s)).excluded).toEqual([]);
    expect((await audit(r.ucId)).map((e) => e.actor_id)).toEqual([owner.s.userId]);
  });

  it('refuses a company that is needed for the account, and one hidden from the lists', async () => {
    const a = await actor(h, 'nm5');
    for (const o of [{ mustKeep: true, contact: 'none' as const }, { riskLevel: 'must_keep' as const }]) {
      const must = await a.seed(o);
      const res = await mark(a.s, must.ucId);
      expect(res.statusCode).toBe(409);
      expect(res.json()).toMatchObject({ code: 'must_keep', detail: expect.stringContaining('cannot be marked as not yours') });
    }
    const ghost = await a.seed({ domainOverride: 'elasticemail.com' });
    expect((await mark(a.s, ghost.ucId)).statusCode).toBe(404);
    expect((await lists(a.s)).excluded).toEqual([]);
  });

  it('validates the id and needs a session and the CSRF token', async () => {
    const a = await actor(h, 'nm6');
    const c = await a.seed();
    expect((await mark(a.s, 'nope')).statusCode).toBe(400);
    expect((await mark(a.s, newId('userCompany'))).statusCode).toBe(404);
    for (const method of ['PUT', 'DELETE'] as const) {
      expect((await h.app.inject({ method, url: `/v1/companies/${c.ucId}/not-mine` })).statusCode).toBe(401);
      expect((await h.app.inject({ method, url: `/v1/companies/${c.ucId}/not-mine`, headers: { cookie: a.s.cookie } })).statusCode).toBe(403);
    }
    expect((await lists(a.s)).excluded).toEqual([]);
  });
});

// ---------- requests ----------

describe('requests for a company marked "not mine"', () => {
  it.each([
    ['a draft', drafted],
    ['an approved draft', approved],
  ])('closes %s in the same step, and sends nothing', async (_name, make) => {
    const a = await actor(h, `nm-unsent-${_name.length}`);
    const r = await make(a);
    expect((await mark(a.s, r.ucId)).statusCode).toBe(200);
    expect(await statusOf(r.id)).toBe('closed');
    const last = (await get(a.s, r.id)).events.at(-1);
    expect(last).toMatchObject({ type: 'closed', actor: 'user', payload: { reason: 'not_mine' } });
    expect((await audit(r.id)).map((e) => e.action)).toContain('request.closed_not_mine');

    expect((await send(a.s, r.id)).statusCode).toBe(409);
    expect((await post(a.s, `/v1/requests/${r.id}/approve`, { draftHash: r.hash })).statusCode).toBe(409);
    expect((await create(a.s, r.ucId)).json()).toMatchObject({ results: [{ outcome: 'blocked', reason: 'company_excluded' }] });
    expect(sender.calls).toBe(0);

    // Undo brings the company back with the draft still closed; a new request can be made.
    const company = (await undo(a.s, r.ucId)).json<{ company: Company }>().company;
    expect(company.openRequest).toBeNull();
    expect(await statusOf(r.id)).toBe('closed');
    expect((await create(a.s, r.ucId)).json()).toMatchObject({ results: [{ outcome: 'created' }] });
  });

  it('keeps a sent request, still checks it for replies, and offers no follow-up', async () => {
    const a = await actor(h, 'nm-sent');
    const r = await sent(a);
    expect((await mark(a.s, r.ucId)).statusCode).toBe(200);
    expect(await statusOf(r.id)).toBe('sent');
    expect((await get(a.s, r.id)).followup).toMatchObject({ state: 'none', dueAt: null, canCreate: false });
    const pollable = await createTrackerRepository(appDb.db).listPollable(h.clock.now, 120, 500);
    expect(pollable.map((p) => p.requestId)).toContain(r.id);

    await advance(31);
    await h.app.services?.followups.sweep();
    expect(await followups(r.id)).toEqual([]);
    expect((await get(a.s, r.id)).followup).toMatchObject({ canCreate: false, blockers: [{ code: 'company_excluded' }] });
    expect((await post(a.s, `/v1/requests/${r.id}/followup`)).json()).toMatchObject({ code: 'company_excluded' });
    expect(sender.calls).toBe(1);
  });

  it('cancels an unsent follow-up; after undo it is drafted again and needs a new approval', async () => {
    const a = await actor(h, 'nm-fu');
    const r = await followupApproved(a);
    expect((await mark(a.s, r.ucId)).statusCode).toBe(200);
    expect(await followups(r.id)).toEqual([{ sequence: 1, status: 'cancelled', approved_hash: null }]);
    expect((await audit(r.id)).map((e) => e.action)).toContain('request.followup_cancelled_not_mine');
    expect((await send(a.s, r.id, 'followup/send')).statusCode).toBe(404);

    await undo(a.s, r.ucId);
    expect((await get(a.s, r.id)).followup).toMatchObject({ state: 'due', canCreate: true, draft: null });
    expect((await post(a.s, `/v1/requests/${r.id}/followup`)).statusCode).toBe(200);
    const again = (await get(a.s, r.id)).followup;
    expect(again).toMatchObject({ state: 'drafted', approved: false });
    expect(again.draft?.version).toBeGreaterThan(1);
    expect(await followups(r.id)).toEqual([{ sequence: 1, status: 'drafted', approved_hash: null }]);
    // The approval given before the cancel does not carry over.
    expect((await send(a.s, r.id, 'followup/send')).json()).toMatchObject({ code: 'approval_required' });
    expect(sender.calls).toBe(1);
  });

  it('lets the sweep draft the follow-up again after undo', async () => {
    const a = await actor(h, 'nm-sweep');
    const r = await followupApproved(a);
    await mark(a.s, r.ucId);
    await h.app.services?.followups.sweep();
    expect((await followups(r.id))[0]?.status).toBe('cancelled');
    await undo(a.s, r.ucId);
    await h.app.services?.followups.sweep();
    expect(await followups(r.id)).toEqual([{ sequence: 1, status: 'drafted', approved_hash: null }]);
  });

  it('refuses while a first send has an unknown result, and changes nothing', async () => {
    const a = await actor(h, 'nm-busy');
    const r = await approved(a);
    sender.beforeSend = () => Promise.reject(new SenderOutcomeUnknownError());
    expect((await send(a.s, r.id)).statusCode).toBe(502);
    const res = await mark(a.s, r.ucId);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'send_in_progress' });
    expect(await statusOf(r.id)).toBe('approved');
    expect((await lists(a.s)).excluded).toEqual([]);
    expect(await audit(r.ucId)).toEqual([]);
  });

  it('refuses while a follow-up is being sent, and changes nothing', async () => {
    const a = await actor(h, 'nm-busy-fu');
    const r = await followupApproved(a);
    let during: number | undefined;
    sender.beforeSend = async () => {
      during = (await mark(a.s, r.ucId)).statusCode;
    };
    expect((await send(a.s, r.id, 'followup/send')).statusCode).toBe(200);
    expect(during).toBe(409);
    expect((await followups(r.id))[0]?.status).toBe('sent');
    expect((await lists(a.s)).excluded).toEqual([]);
  });

  it('makes no draft for a company that is marked while the draft is being prepared', async () => {
    const a = await actor(h, 'nm-race');
    const c = await a.seed();
    // Another connection marks the company and holds the row, so drafting reads it as active and then has to wait.
    const other = new pg.Client({ connectionString: t.appUrl });
    await other.connect();
    try {
      await other.query('BEGIN');
      await other.query(`UPDATE user_companies SET status = 'not_mine' WHERE id = $1`, [c.ucId]);
      await other.query('SELECT 1 FROM user_companies WHERE id = $1 FOR UPDATE', [c.ucId]);
      const drafting = create(a.s, c.ucId).then((r) => r.json<{ results: Array<{ outcome: string; reason?: string }> }>().results[0]);
      const waiting = async () => (await t.owner.query(`SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`)).rowCount;
      await vi.waitFor(async () => expect(await waiting()).toBeGreaterThan(0), { timeout: 5000 });
      await other.query('COMMIT');
      expect(await drafting).toMatchObject({ outcome: 'blocked', reason: 'company_excluded' });
    } finally {
      await other.end();
    }
    expect(await row('SELECT id FROM requests WHERE user_company_id = $1', c.ucId)).toEqual([]);
  });

  it('cannot be kept while it is marked', async () => {
    const a = await actor(h, 'nm-keep');
    const c = await a.seed();
    await mark(a.s, c.ucId);
    expect((await keep(a.s, c.ucId)).json()).toMatchObject({ code: 'company_excluded' });
  });
});
