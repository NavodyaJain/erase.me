// Real sending is owner-only (roadmap 1.11, ADR 0020). A stubbed real sender stands in for Gmail: nothing leaves the machine.
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { actorFactory, type Actor, type SeedOptions } from '../../../test/actors.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { authed, buildHarness, type Harness, type Session } from '../../../test/harness.js';
import { SEND_PERMISSION_MESSAGE, type OutgoingMessage, type RequestSender, type SentMessage } from './sender.js';

const OWNER = 'owner-real@example.test';

class StubRealSender implements RequestSender {
  readonly mode = 'real' as const;
  readonly messages: OutgoingMessage[] = [];
  send(m: OutgoingMessage): Promise<SentMessage> {
    this.messages.push(m);
    const n = this.messages.length;
    return Promise.resolve({ threadId: `thr-${n}`, messageId: `msg-${n}`, rfcMessageId: `rfc-${n}@mail.example.com`, delivery: 'real' });
  }
}

interface View {
  request: { id: string; status: string };
  draft: { hash: string; subject: string; body: string; to: string };
  approved: boolean;
  canSend: boolean;
  sendMode: 'real' | 'test' | 'unavailable';
  useForm: boolean;
  blockers: Array<{ code: string; message: string }>;
  events: Array<{ type: string; payload: Record<string, unknown> }>;
}

let t: TestDb;
let h: Harness;
const stub = new StubRealSender();
const actor = actorFactory(() => t);

beforeAll(async () => {
  t = await createTestDb();
  // The real sender is available in this process; only the owner's account is on the allowlist.
  h = await buildHarness(t, { sender: { kind: 'ready', sender: stub }, realSendAllowedFor: (email) => email === OWNER });
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});
beforeEach(() => {
  stub.messages.length = 0;
});

const api = {
  create: (s: Session, ids: string[]) => h.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(s), payload: { userCompanyIds: ids } }),
  get: (s: Session, id: string) => h.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: s.cookie } }),
  edit: (s: Session, id: string, baseHash: string, subject: string, body: string) =>
    h.app.inject({ method: 'PATCH', url: `/v1/requests/${id}/draft`, headers: authed(s), payload: { baseHash, subject, body } }),
  approve: (s: Session, id: string, draftHash: string) => h.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(s), payload: { draftHash } }),
  send: (s: Session, id: string, key = `key-${randomBytes(8).toString('hex')}`) =>
    h.app.inject({ method: 'POST', url: `/v1/requests/${id}/send`, headers: { ...authed(s), 'idempotency-key': key } }),
};

/** A request for a company with the given contact, and its first view. */
async function request(a: Actor, o: SeedOptions = { contact: 'real' }) {
  const c = await a.seed(o);
  const created = (await api.create(a.s, [c.ucId])).json<{ results: Array<{ requestId?: string }> }>().results[0];
  if (!created?.requestId) throw new Error(`no request: ${JSON.stringify(created)}`);
  const view = (await api.get(a.s, created.requestId)).json<View>();
  return { ...c, id: created.requestId, view };
}

const owner = () => actor(h, 'owner-real');
const other = () => actor(h, 'other-real');
const sql = (q: string, p: unknown[] = []) => t.owner.query(q, p);

describe('real sending is owner-only', () => {
  it('is a test send by default: with nobody on the allowlist the real sender is never used', async () => {
    const closed = await buildHarness(t, { sender: { kind: 'ready', sender: stub } }); // no allowlist: the default
    try {
      const a = await actor(closed, 'nobody-real');
      const c = await a.seed({ contact: 'real' });
      const id = (await closed.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(a.s), payload: { userCompanyIds: [c.ucId] } })).json<{ results: Array<{ requestId: string }> }>().results[0]?.requestId as string;
      const v = (await closed.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: a.s.cookie } })).json<View>();
      expect(v.sendMode).toBe('test');
      await closed.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(a.s), payload: { draftHash: v.draft.hash } });
      const res = await closed.app.inject({ method: 'POST', url: `/v1/requests/${id}/send`, headers: { ...authed(a.s), 'idempotency-key': 'key-default-fake' } });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ delivery: 'fake', notice: expect.any(String) });
      expect(stub.messages).toHaveLength(0);
    } finally {
      await closed.app.close();
    }
  });

  it('sends for real from the owner’s account, to a verified email contact, once the exact draft is approved, and records it without the message', async () => {
    const a = await owner();
    const r = await request(a);
    expect(r.view.sendMode).toBe('real');
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ delivery: 'real' });
    expect(res.json()).not.toHaveProperty('notice');
    expect(stub.messages).toHaveLength(1);
    expect(stub.messages[0]).toMatchObject({ to: r.contactEmail, subject: r.view.draft.subject, body: r.view.draft.body });
    // The activity log records the send like any other, and no message text.
    const done = (await api.get(a.s, r.id)).json<View>();
    const sent = done.events.find((e) => e.type === 'sent');
    expect(sent?.payload).toEqual({ version: 1, delivery: 'real' });
    const stored = await sql(`SELECT payload::text AS p FROM request_events WHERE request_id = $1`, [r.id]);
    expect(stored.rows.map((x: { p: string }) => x.p).join(' ')).not.toContain('Thank you');
    expect(Number((await sql(`SELECT count(*) AS n FROM audit_log WHERE action = 'request.sent' AND target_id = $1`, [r.id])).rows[0]?.n)).toBe(1);
  });

  it('refuses another account: it gets a labelled test send, and the real sender is never called', async () => {
    const a = await other();
    const r = await request(a);
    expect(r.view.sendMode).toBe('test');
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ delivery: 'fake' });
    expect(stub.messages).toHaveLength(0);
  });

  it('never sends an auto-found contact: it cannot be approved, and one that becomes auto-found after approval cannot be sent', async () => {
    const a = await owner();
    const found = await request(a);
    await sql(`UPDATE companies SET grievance_status = 'auto_found', grievance_verified_on = NULL, grievance_found_on = CURRENT_DATE WHERE id = $1`, [found.companyId]);
    const refused = await api.approve(a.s, found.id, found.view.draft.hash);
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ code: 'contact_unreviewed' });
    expect((await api.send(a.s, found.id)).json()).toMatchObject({ code: 'approval_required' });

    const later = await request(a);
    expect((await api.approve(a.s, later.id, later.view.draft.hash)).statusCode).toBe(200);
    await sql(`UPDATE companies SET grievance_status = 'auto_found', grievance_verified_on = NULL, grievance_found_on = CURRENT_DATE WHERE id = $1`, [later.companyId]);
    const res = await api.send(a.s, later.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'contact_unreviewed' });
    expect(stub.messages).toHaveLength(0);
  });

  it('never sends a contact last checked more than 365 days ago', async () => {
    const a = await owner();
    const r = await request(a);
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    await sql(`UPDATE companies SET grievance_verified_on = CURRENT_DATE - 400 WHERE id = $1`, [r.companyId]);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'contact_stale' });
    expect(stub.messages).toHaveLength(0);
  });

  it('refuses a draft that was never approved', async () => {
    const a = await owner();
    const r = await request(a);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'approval_required' });
    expect(stub.messages).toHaveLength(0);
  });

  it('refuses a draft that was edited after it was approved: the approval was for the earlier text', async () => {
    const a = await owner();
    const r = await request(a);
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    const edited = await api.edit(a.s, r.id, r.view.draft.hash, r.view.draft.subject, `${r.view.draft.body}\nOne more line.`);
    expect(edited.statusCode).toBe(200);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'approval_required' });
    expect(stub.messages).toHaveLength(0);
  });

  it('never sends to a web-form contact, for anyone', async () => {
    const a = await owner();
    const r = await request(a, { contact: 'realform' });
    expect(r.view.useForm).toBe(true);
    const approve = await api.approve(a.s, r.id, r.view.draft.hash);
    expect(approve.statusCode).toBe(409);
    expect(approve.json()).toMatchObject({ code: 'use_form' });
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'use_form' });
    expect(stub.messages).toHaveLength(0);
  });

  it('sends once for one Idempotency-Key, and replays the answer', async () => {
    const a = await owner();
    const r = await request(a);
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    const first = await api.send(a.s, r.id, 'key-same-send');
    const again = await api.send(a.s, r.id, 'key-same-send');
    expect(first.statusCode).toBe(200);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual(first.json());
    expect(stub.messages).toHaveLength(1);
  });

  it('asks the owner to reconnect Gmail when the send permission is missing, in the view and at send time', async () => {
    const a = await owner();
    const r = await request(a);
    expect((await api.approve(a.s, r.id, r.view.draft.hash)).statusCode).toBe(200);
    await sql(`UPDATE inboxes SET scopes = ARRAY['gmail.readonly']::text[] WHERE id = $1`, [a.inboxId]);
    const view = (await api.get(a.s, r.id)).json<View>();
    expect(view.canSend).toBe(false);
    expect(view.blockers).toEqual([expect.objectContaining({ code: 'send_permission_missing', message: SEND_PERMISSION_MESSAGE })]);
    expect(SEND_PERMISSION_MESSAGE).toMatch(/Reconnect Gmail/);
    const res = await api.send(a.s, r.id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'send_permission_missing' });
    expect(stub.messages).toHaveLength(0);
  });
});
