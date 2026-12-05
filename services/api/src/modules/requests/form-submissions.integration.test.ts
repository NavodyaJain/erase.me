// A form the person fills in themselves: recording it, finding a possible reply by sender domain, and the 30-day
// reminder. Fictional companies only. Nothing is ever sent.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { actorFactory, type Actor } from '../../../test/actors.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { authed, buildHarness, type Harness, type Session } from '../../../test/harness.js';
import { FakeGmailSender } from './sender.js';

const DAY = 86_400_000;
const BASE = new Date('2026-11-22T10:00:00Z');
let t: TestDb;
let h: Harness;
const sender = new FakeGmailSender(true);
const actor = actorFactory(() => t);
beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t, { sender: { kind: 'ready', sender } });
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});
beforeEach(() => {
  h.clock.now = new Date(BASE);
  h.gmail.messages = [];
});

interface View {
  request: { status: string; sentAt: string | null; channel: string };
  draft: { hash: string; subject: string; body: string };
  replies: { count: number };
  possibleReply: { receivedAt: string; senderDomain: string | null } | null;
  reminderDue: boolean;
  canMarkSubmitted: boolean;
  events: Array<{ type: string; actor: string }>;
}
const get = async (s: Session, id: string) => (await h.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: s.cookie } })).json<View>();
const item = async (s: Session, id: string) =>
  (await h.app.inject({ method: 'GET', url: '/v1/requests', headers: { cookie: s.cookie } })).json<{ requests: Array<{ id: string; status: string; possibleReply: boolean; reminderDue: boolean }> }>().requests.find((r) => r.id === id);
const post = (s: Session, url: string, payload: object) => h.app.inject({ method: 'POST', url, headers: authed(s), payload });
const answer = (s: Session, id: string, isReply: boolean) => post(s, `/v1/requests/${id}/possible-reply`, { isReply });
const advance = async (days: number) => {
  h.clock.now = new Date(h.clock.now.getTime() + days * DAY);
  await t.owner.query(`UPDATE sessions SET expires_at = '2100-01-01T00:00:00Z' WHERE revoked_at IS NULL`);
};
const poll = () => h.app.services?.replies.runOnce();
const mail = (id: string, from: string, at: Date, over: Record<string, unknown> = {}) => ({ id, receivedAt: at, from, subject: 'About your request', ...over });
const later = (days: number) => new Date(BASE.getTime() + days * DAY);

/** A web-form request with its draft ready, for a company whose domain is `domain`. */
async function ready(a: Actor, domain: string, unchecked = false) {
  const c = await a.seed({ contact: 'form', domainOverride: domain });
  if (unchecked) await t.owner.query(`UPDATE companies SET grievance_status = 'auto_found', grievance_verified_on = NULL, grievance_found_on = '2026-11-01' WHERE id = $1`, [c.companyId]);
  const id = (await post(a.s, '/v1/requests/drafts', { userCompanyIds: [c.ucId] })).json<{ results: Array<{ requestId: string }> }>().results[0]?.requestId as string;
  const v = await get(a.s, id);
  await h.app.inject({ method: 'PATCH', url: `/v1/requests/${id}/draft`, headers: authed(a.s), payload: { baseHash: v.draft.hash, subject: v.draft.subject, body: v.draft.body.split('\n').filter((l) => !l.startsWith('[OPEN')).join('\n') } });
  return { id, view: await get(a.s, id) };
}
async function submitted(a: Actor, domain: string) {
  const r = await ready(a, domain, true);
  expect((await post(a.s, `/v1/requests/${r.id}/submitted`, { draftHash: r.view.draft.hash })).statusCode).toBe(200);
  return r.id;
}

describe('"I submitted this"', () => {
  it('records the date and moves the request to waiting, even for an unchecked form contact, sending nothing', async () => {
    const a = await actor(h, 'form1');
    const r = await ready(a, 'chess-sample.example', true);
    expect(r.view.canMarkSubmitted).toBe(true);
    const res = await post(a.s, `/v1/requests/${r.id}/submitted`, { draftHash: r.view.draft.hash });
    expect(res.statusCode).toBe(200);
    const v = res.json<View>();
    expect(v.request).toMatchObject({ status: 'sent', channel: 'web_form', sentAt: BASE.toISOString() });
    expect(v.events.at(-1)).toMatchObject({ type: 'submitted', actor: 'user' });
    expect(sender.calls).toBe(0);
  });

  it('still refuses to approve or send that unchecked contact', async () => {
    const a = await actor(h, 'form2');
    const r = await ready(a, 'unchecked-sample.example', true);
    expect((await post(a.s, `/v1/requests/${r.id}/approve`, { draftHash: r.view.draft.hash })).statusCode).toBe(409);
    expect(sender.calls).toBe(0);
  });
});

describe('a possible reply, by sender domain', () => {
  it('is offered only for the company’s own domain, after the submission date, and changes no status by itself', async () => {
    const a = await actor(h, 'dom1');
    const id = await submitted(a, 'pins-sample.example');
    h.gmail.messages = [
      mail('before', 'help@pins-sample.example', later(-2)),
      mail('other', 'help@other-sample.example', later(2)),
      mail('lookalike', 'help@pins-sample.example.evil.example', later(2)),
      mail('news', 'news@pins-sample.example', later(2), { listUnsubscribe: true }),
    ];
    await advance(3);
    await poll();
    expect((await get(a.s, id)).possibleReply).toBeNull();

    h.gmail.messages.push(mail('reply', 'Support <privacy@mail.pins-sample.example>', later(2)));
    await poll();
    const v = await get(a.s, id);
    expect(v.possibleReply).toEqual({ receivedAt: later(2).toISOString(), senderDomain: 'pins-sample.example' });
    expect(v.request.status).toBe('sent');
    expect(v.replies.count).toBe(0);
    expect(await item(a.s, id)).toMatchObject({ possibleReply: true });
  });

  it('keeps only the id, the time and the domain', async () => {
    const a = await actor(h, 'dom2');
    const id = await submitted(a, 'keep-sample.example');
    h.gmail.messages = [mail('k1', 'Person Name <someone@keep-sample.example>', later(1))];
    await advance(2);
    await poll();
    const { rows } = await t.owner.query('SELECT * FROM request_replies WHERE request_id = $1', [id]);
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toMatch(/someone|Person Name|About your request/);
  });

  it('becomes a reply only when the person says so', async () => {
    const a = await actor(h, 'dom3');
    const id = await submitted(a, 'yes-sample.example');
    h.gmail.messages = [mail('y1', 'a@yes-sample.example', later(1))];
    await advance(2);
    await poll();
    const res = await answer(a.s, id, true);
    expect(res.statusCode).toBe(200);
    expect(res.json<View>()).toMatchObject({ request: { status: 'reply_received' }, possibleReply: null, replies: { count: 1 } });
    expect((await answer(a.s, id, true)).statusCode).toBe(409);
  });

  it('is set aside when the person says no, and not offered again', async () => {
    const a = await actor(h, 'dom4');
    const id = await submitted(a, 'no-sample.example');
    h.gmail.messages = [mail('n1', 'a@no-sample.example', later(1))];
    await advance(2);
    await poll();
    expect((await answer(a.s, id, false)).json<View>()).toMatchObject({ request: { status: 'sent' }, possibleReply: null });
    await poll();
    expect((await get(a.s, id)).possibleReply).toBeNull();
  });

  it('cannot be answered by another person', async () => {
    const a = await actor(h, 'dom5');
    const b = await actor(h, 'dom6');
    const id = await submitted(a, 'mine-sample.example');
    expect((await answer(b.s, id, true)).statusCode).toBe(404);
  });
});

describe('the 30-day reminder', () => {
  it('is due from day 30 and not before, until a reply is confirmed', async () => {
    const a = await actor(h, 'rem1');
    const id = await submitted(a, 'slow-sample.example');
    await advance(29);
    expect((await get(a.s, id)).reminderDue).toBe(false);
    await advance(1);
    expect((await get(a.s, id)).reminderDue).toBe(true);
    expect(await item(a.s, id)).toMatchObject({ reminderDue: true });
    h.gmail.messages = [mail('r1', 'a@slow-sample.example', later(20))];
    await poll();
    await answer(a.s, id, true);
    expect((await get(a.s, id)).reminderDue).toBe(false);
  });
});
