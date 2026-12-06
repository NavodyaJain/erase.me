// Rescan and automatic rescan (roadmap 1.13). Fictional companies only; nothing is sent.
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { actorFactory, type Actor } from '../../../test/actors.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { authed, buildHarness, type FakeMessage, type Harness, type Session } from '../../../test/harness.js';
import { PgTaskLock, Scheduler } from '../../jobs/scheduler.js';
import { GmailApiError } from './gmail.client.js';
import { FakeGmailSender } from '../requests/sender.js';
import { resyncBackoffMs } from './auto-resync.js';

const HOUR = 3_600_000;
let t: TestDb;
let h: Harness;
let pool: pg.Pool;
const sender = new FakeGmailSender(true);
const actor = actorFactory(() => t);
beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t, { sender: { kind: 'ready', sender } });
  pool = new pg.Pool({ connectionString: t.appUrl, max: 4 });
});
afterAll(async () => {
  await pool.end();
  await h.app.close();
  await t.drop();
});
beforeEach(() => {
  h.gmail.messages = [];
  sender.calls = 0;
});

const pause = (ms = 15) => new Promise((done) => setTimeout(done, ms));
/** The app's clock is real time, moved on by `hours`: rows are stamped by the database, so the two must agree. */
const clockAt = (hours = 0) => {
  h.clock.now = new Date(Date.now() + hours * HOUR);
};
const mail = (domain: string): FakeMessage[] => [
  { id: `${domain}-1`, receivedAt: new Date('2026-01-10'), from: `"Shop" <no-reply@mail.${domain}>`, subject: 'Your receipt', listUnsubscribe: false },
  { id: `${domain}-2`, receivedAt: new Date('2026-02-10'), from: `"Shop" <no-reply@mail.${domain}>`, subject: 'Welcome to the app', listUnsubscribe: true },
];
const post = (s: Session, url: string, payload?: object) => h.app.inject({ method: 'POST', url, headers: authed(s), ...(payload ? { payload } : {}) });
const put = (s: Session, url: string, payload: object) => h.app.inject({ method: 'PUT', url, headers: authed(s), payload });
interface Item { id: string; company: string; domain: string; kept: boolean; newSinceLastScan: boolean }
const lists = async (s: Session) => (await h.app.inject({ method: 'GET', url: '/v1/companies', headers: { cookie: s.cookie } })).json<{ companies: Item[]; excluded: Array<{ id: string }> }>();
const inboxOf = async (s: Session, id: string) =>
  (await h.app.inject({ method: 'GET', url: '/v1/inboxes', headers: { cookie: s.cookie } })).json<{ inboxes: Array<{ id: string; lastScanAt: string | null; autoResyncHours: number; autoResyncNoticePending: boolean }> }>().inboxes.find((i) => i.id === id);
const scanIt = async (a: Actor) => {
  const res = await post(a.s, `/v1/inboxes/${a.inboxId}/scan`);
  await h.queue.drain();
  return res;
};
const scanCount = async (inboxId: string) => Number((await t.owner.query<{ n: string }>('SELECT count(*) AS n FROM scans WHERE inbox_id = $1', [inboxId])).rows[0]?.n);
const resyncRow = async (inboxId: string) => (await t.owner.query<{ failures: number; retry: Date | null }>('SELECT resync_failures AS failures, resync_retry_at AS retry FROM inboxes WHERE id = $1', [inboxId])).rows[0];
/** The inbox was last scanned this many hours before the app's clock. */
const scannedAgo = (inboxId: string, hours: number) => t.owner.query('UPDATE inboxes SET last_scan_at = $2 WHERE id = $1', [inboxId, new Date(h.clock.now.getTime() - hours * HOUR)]);

describe('Scan again', () => {
  it('shows what is new since the last scan, keeps Keep and Not mine, and leaves a sent request alone', async () => {
    const a = await actor(h, 'rs1');
    const kept = await a.seed({ name: 'Kept Shop', domainOverride: 'kept-shop.example' });
    const gone = await a.seed({ name: 'Gone Shop', domainOverride: 'gone-shop.example' });
    const plain = await a.seed({ name: 'Plain Shop', domainOverride: 'plain-shop.example' });
    h.gmail.messages = [...mail('kept-shop.example'), ...mail('gone-shop.example'), ...mail('plain-shop.example')];

    clockAt();
    await scanIt(a);
    expect((await lists(a.s)).companies.every((c) => !c.newSinceLastScan)).toBe(true); // the first scan: nothing is "new"

    expect((await put(a.s, `/v1/companies/${kept.ucId}/keep`, {})).statusCode).toBe(200);
    expect((await put(a.s, `/v1/companies/${gone.ucId}/not-mine`, {})).statusCode).toBe(200);
    const drafted = (await post(a.s, '/v1/requests/drafts', { userCompanyIds: [plain.ucId] })).json<{ results: Array<{ requestId: string }> }>().results[0]?.requestId as string;
    const draft = (await h.app.inject({ method: 'GET', url: `/v1/requests/${drafted}`, headers: { cookie: a.s.cookie } })).json<{ draft: { hash: string; subject: string; body: string } }>().draft;
    await h.app.inject({ method: 'PATCH', url: `/v1/requests/${drafted}/draft`, headers: authed(a.s), payload: { baseHash: draft.hash, subject: draft.subject, body: draft.body.split('\n').filter((l) => !l.startsWith('[OPEN')).join('\n') } });
    const edited = (await h.app.inject({ method: 'GET', url: `/v1/requests/${drafted}`, headers: { cookie: a.s.cookie } })).json<{ draft: { hash: string } }>().draft.hash;
    await post(a.s, `/v1/requests/${drafted}/approve`, { draftHash: edited });
    const sentRes = await h.app.inject({ method: 'POST', url: `/v1/requests/${drafted}/send`, headers: { ...authed(a.s), 'idempotency-key': 'rescan-key-0001' } });
    expect(sentRes.statusCode).toBe(200);
    const before = (await t.owner.query('SELECT status, sent_at, due_at FROM requests WHERE id = $1', [drafted])).rows[0];

    await pause();
    clockAt(); // real time again: rows are stamped by the database
    h.gmail.messages = [...h.gmail.messages, ...mail('fresh-shop.example')];
    await scanIt(a);

    const now = await lists(a.s);
    expect(now.companies.filter((c) => c.newSinceLastScan).map((c) => c.domain)).toEqual(['fresh-shop.example']);
    expect(now.companies.find((c) => c.id === kept.ucId)).toMatchObject({ kept: true, newSinceLastScan: false });
    expect(now.companies.some((c) => c.id === gone.ucId)).toBe(false);
    expect(now.excluded.map((c) => c.id)).toEqual([gone.ucId]);
    expect((await t.owner.query('SELECT status, sent_at, due_at FROM requests WHERE id = $1', [drafted])).rows[0]).toEqual(before);
    expect(sender.calls).toBe(1); // the one test send, and nothing because of the rescan

    await pause();
    clockAt();
    await scanIt(a); // nothing new this time: "new" refers to the latest scan only
    expect((await lists(a.s)).companies.some((c) => c.newSinceLastScan)).toBe(false);
  });

  it('says what a scan reads at most', async () => {
    const a = await actor(h, 'rs2');
    const res = await h.app.inject({ method: 'GET', url: '/v1/scan-limits', headers: { cookie: a.s.cookie } });
    expect(res.json()).toEqual({ maxMessages: h.env.SCAN_MAX_MESSAGES, windowYears: h.env.SCAN_WINDOW_YEARS ?? null });
    expect((await h.app.inject({ method: 'GET', url: '/v1/scan-limits' })).statusCode).toBe(401);
  });
});

describe('the schedule', () => {
  it('is every 24 hours by default, with a one-time notice that stays gone once dismissed', async () => {
    const a = await actor(h, 'rs3');
    expect(await inboxOf(a.s, a.inboxId)).toMatchObject({ autoResyncHours: 24, autoResyncNoticePending: true });
    const done = await post(a.s, `/v1/inboxes/${a.inboxId}/auto-resync-notice`);
    expect(done.json<{ inbox: object }>().inbox).toMatchObject({ autoResyncNoticePending: false });
    await post(a.s, `/v1/inboxes/${a.inboxId}/auto-resync-notice`); // idempotent
    expect(await inboxOf(a.s, a.inboxId)).toMatchObject({ autoResyncNoticePending: false });
    await put(a.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours: 0 });
    await put(a.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours: 6 });
    expect(await inboxOf(a.s, a.inboxId)).toMatchObject({ autoResyncHours: 6, autoResyncNoticePending: false });
  });

  it.each([6, 12, 24, 0])('accepts %i hours and answers with the inbox', async (hours) => {
    const a = await actor(h, `rs-set-${hours}`);
    const res = await put(a.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours });
    expect(res.statusCode).toBe(200);
    expect(res.json<{ inbox: { autoResyncHours: number } }>().inbox.autoResyncHours).toBe(hours);
  });

  it('refuses other choices, another person’s inbox, and a call with no session or token', async () => {
    const a = await actor(h, 'rs4');
    const b = await actor(h, 'rs5');
    for (const hours of [1, 7, 48, -6, '24']) expect((await put(a.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours })).statusCode).toBe(400);
    expect((await put(b.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours: 6 })).statusCode).toBe(404);
    expect((await post(b.s, `/v1/inboxes/${a.inboxId}/auto-resync-notice`)).statusCode).toBe(404);
    expect((await h.app.inject({ method: 'PUT', url: `/v1/inboxes/${a.inboxId}/auto-resync`, payload: { hours: 6 } })).statusCode).toBe(401);
    expect(await inboxOf(a.s, a.inboxId)).toMatchObject({ autoResyncHours: 24 });
  });
});

describe('automatic rescans', () => {
  it.each([
    [24, 23, false],
    [24, 25, true],
    [12, 11, false],
    [12, 13, true],
    [6, 5, false],
    [6, 7, true],
    [0, 500, false],
  ])('every %i hours: last scanned %i hours ago, due %s', async (hours, ago, due) => {
    const a = await actor(h, `rs-due-${hours}-${ago}`);
    await put(a.s, `/v1/inboxes/${a.inboxId}/auto-resync`, { hours });
    clockAt();
    await scannedAgo(a.inboxId, ago);
    const before = await scanCount(a.inboxId);
    await h.app.services?.resync.runOnce();
    await h.queue.drain();
    expect((await scanCount(a.inboxId)) - before).toBe(due ? 1 : 0);
  });

  it('does not start a second scan while one is running or queued', async () => {
    const a = await actor(h, 'rs6');
    clockAt();
    await scannedAgo(a.inboxId, 30);
    await t.owner.query(`INSERT INTO scans (id, inbox_id, status) VALUES ('scn_0000000000000000000000RS6A', $1, 'running')`, [a.inboxId]);
    const before = await scanCount(a.inboxId);
    await h.app.services?.resync.runOnce();
    expect(await scanCount(a.inboxId)).toBe(before);
  });

  it('never rescans an inbox that was never scanned: the first scan is the person’s', async () => {
    const a = await actor(h, 'rs7');
    const before = await scanCount(a.inboxId);
    await h.app.services?.resync.runOnce();
    expect(await scanCount(a.inboxId)).toBe(before);
  });

  it.each([
    ['the inbox is disconnected', (a: Actor) => t.owner.query(`UPDATE inboxes SET status = 'disconnected', token_ciphertext = NULL, token_key_id = NULL, disconnected_at = now(), purge_after = now() + interval '30 days' WHERE id = $1`, [a.inboxId])],
    ['the grant was revoked', (a: Actor) => t.owner.query(`UPDATE inboxes SET status = 'error' WHERE id = $1`, [a.inboxId])],
    ['the account is being deleted', (a: Actor) => t.owner.query(`UPDATE users SET status = 'deleting', deleted_at = now() WHERE id = $1`, [a.s.userId])],
  ])('stops when %s', async (_name, stop) => {
    const a = await actor(h, `rs-stop-${_name.length}`);
    clockAt();
    await scannedAgo(a.inboxId, 30);
    await stop(a);
    const before = await scanCount(a.inboxId);
    expect(await h.app.services?.resync.runOnce()).toMatchObject({ due: expect.any(Number) });
    expect(await scanCount(a.inboxId)).toBe(before);
  });

  it('waits longer after each failure, and starts again from scratch after a scan finishes', async () => {
    const a = await actor(h, 'rs8');
    h.gmail.messages = mail('backoff-shop.example');
    clockAt();
    await scannedAgo(a.inboxId, 30);
    const fail = () => {
      h.gmail.failListOn = { call: h.gmail.listCalls + 1, error: new GmailApiError('quota') };
    };

    fail();
    await h.app.services?.resync.runOnce();
    await h.queue.drain();
    let row = await resyncRow(a.inboxId);
    expect(row?.failures).toBe(1);
    expect(row?.retry?.getTime()).toBeGreaterThan(h.clock.now.getTime() + resyncBackoffMs(1) - 5_000);

    const afterFirst = await scanCount(a.inboxId);
    await h.app.services?.resync.runOnce(); // still inside the back-off
    expect(await scanCount(a.inboxId)).toBe(afterFirst);

    clockAt(0.3); // 18 minutes: past the first wait
    fail();
    await h.app.services?.resync.runOnce();
    await h.queue.drain();
    row = await resyncRow(a.inboxId);
    expect(row?.failures).toBe(2);
    expect(row?.retry?.getTime()).toBeGreaterThan(h.clock.now.getTime() + resyncBackoffMs(2) - 5_000);

    clockAt(1); // past the second wait: this one works
    await h.app.services?.resync.runOnce();
    await h.queue.drain();
    expect(await resyncRow(a.inboxId)).toMatchObject({ failures: 0, retry: null });
  });

  it('doubles the wait to a ceiling of six hours', () => {
    expect([1, 2, 3, 4, 5, 6, 9].map((n) => resyncBackoffMs(n) / 60_000)).toEqual([15, 30, 60, 120, 240, 360, 360]);
  });

  it('reads headers only and stores no message text', async () => {
    const a = await actor(h, 'rs9');
    h.gmail.messages = [{ id: 'hdr-1', receivedAt: new Date('2026-03-01'), from: '"Secret Person" <orders@mail.header-shop.example>', subject: 'Your receipt for SECRET-ORDER-777', listUnsubscribe: false }];
    clockAt();
    await scanIt(a);
    await scannedAgo(a.inboxId, 30);
    await h.app.services?.resync.runOnce();
    await h.queue.drain();
    const stored = JSON.stringify((await t.owner.query('SELECT * FROM user_companies WHERE inbox_id = $1', [a.inboxId])).rows);
    expect(stored).not.toMatch(/SECRET-ORDER|Secret Person|orders@/);
  });
});

describe('the scheduler', () => {
  it('never lets two runs of the task overlap, even from two processes', async () => {
    let running = 0;
    let peak = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const make = () => {
      const s = new Scheduler({ lock: new PgTaskLock(pool), log: { info: () => undefined, warn: () => undefined } });
      s.add({
        name: 'auto-resync-test',
        everyMs: 60_000,
        run: async () => {
          running += 1;
          peak = Math.max(peak, running);
          await gate;
          running -= 1;
        },
      });
      return s;
    };
    const [one, two] = [make(), make()];
    const first = one.runNow('auto-resync-test');
    await pause(100);
    expect(await two.runNow('auto-resync-test')).toEqual({ status: 'busy' });
    release();
    expect((await first).status).toBe('ran');
    expect(peak).toBe(1);
    expect((await two.runNow('auto-resync-test')).status).toBe('ran'); // the lock is free again
  });

  it('has the auto-resync task registered with the other jobs', () => {
    expect(h.app.services?.resync.task()).toMatchObject({ name: 'auto-resync', everyMs: 15 * 60_000 });
  });
});
