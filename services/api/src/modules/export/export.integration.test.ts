import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { actorFactory, type Actor } from '../../../test/actors.js';
import { authed, buildHarness, type Harness, type Session } from '../../../test/harness.js';
import { newId } from '../../common/ids.js';
import { FakeGmailSender } from '../requests/sender.js';
import type { DataExport } from './export.service.js';

let t: TestDb;
let h: Harness;
const sender = new FakeGmailSender(true);

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t, { sender: { kind: 'ready', sender } });
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});

const actor = actorFactory(() => t);
const key = () => `key-${randomBytes(8).toString('hex')}`;
const exportOf = (s: Session, harness = h) => harness.app.inject({ method: 'GET', url: '/v1/me/export', headers: { cookie: s.cookie } });

interface View {
  draft: { hash: string; subject: string; body: string };
}

/** Draft, resolve the [OPEN] line, approve and send one request by email with the fake sender. */
async function sentRequest(a: Actor, name: string) {
  const c = await a.seed({ name });
  const created = await h.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(a.s), payload: { userCompanyIds: [c.ucId] } });
  const id = created.json<{ results: Array<{ requestId?: string }> }>().results[0]?.requestId;
  if (!id) throw new Error(`no request: ${created.body}`);
  const v = (await h.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: a.s.cookie } })).json<View>();
  const body = `${v.draft.body.split('\n').filter((l) => !l.startsWith('[OPEN')).join('\n')}\nThank you for your help.`;
  const edited = (await h.app.inject({ method: 'PATCH', url: `/v1/requests/${id}/draft`, headers: authed(a.s), payload: { baseHash: v.draft.hash, subject: v.draft.subject, body } })).json<View>();
  expect((await h.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(a.s), payload: { draftHash: edited.draft.hash } })).statusCode).toBe(200);
  expect((await h.app.inject({ method: 'POST', url: `/v1/requests/${id}/send`, headers: { ...authed(a.s), 'idempotency-key': key() } })).statusCode).toBe(200);
  return { id, ucId: c.ucId, approvedBody: body, approvedHash: edited.draft.hash };
}

const auditRows = async (userId: string) =>
  (await t.owner.query<{ action: string; target_id: string; reason: string | null }>('SELECT action, target_id, reason FROM audit_log WHERE action = $1 AND actor_id = $2', ['account.data_exported', userId])).rows;

describe('GET /v1/me/export: Download my data', () => {
  it('holds the person’s companies and request history: the approved text, statuses, dates, replies as counts and their own reported answer', async () => {
    const a = await actor(h, 'exp-full');
    await a.seed({ name: 'Quiet Shop', status: 'not_mine', signals: ['newsletter'] });
    const r = await sentRequest(a, 'Answered Shop');
    await h.app.inject({ method: 'PUT', url: `/v1/requests/${r.id}/outcome`, headers: authed(a.s), payload: { outcome: 'confirmed_erased' } });
    await t.owner.query(`INSERT INTO request_replies (id, request_id, gmail_message_id, received_at, sender_domain, sender_match, automatic) VALUES ($1, $2, 'msg-a', now(), 'shop.example', 'company', false), ($3, $2, 'msg-b', now(), 'shop.example', 'company', true)`, [
      newId('reply'),
      r.id,
      newId('reply'),
    ]);

    const res = await exportOf(a.s);
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/json/);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['content-disposition']).toMatch(/^attachment; filename="erase-me-data-\d{4}-\d\d-\d\d\.json"$/);
    const data = res.json<DataExport>();
    expect(data).toMatchObject({ format: 'erase-me-data', version: 1 });
    expect(data.about).toContain('Gmail');

    expect(data.companies.map((c) => c.name).sort()).toEqual(['Answered Shop', 'Quiet Shop']);
    expect(data.companies.find((c) => c.name === 'Quiet Shop')).toMatchObject({ status: 'not_mine', signals: ['newsletter'], keptAt: null });

    expect(data.requests).toHaveLength(1);
    const req = data.requests[0];
    expect(req).toMatchObject({ company: 'Answered Shop', channel: 'email', status: 'replied_deleted', outcome: 'confirmed_erased', followups: [] });
    expect(req?.text).toMatchObject({ approved: true, to: 'privacy@example.com', body: r.approvedBody });
    expect(req?.sentAt).toMatch(/^\d{4}-/);
    expect(req?.replies).toMatchObject({ count: 1, automaticCount: 1 });
    expect(req?.history.map((e) => e.event)).toEqual(expect.arrayContaining(['drafted', 'approved', 'sent', 'outcome_set']));
    expect(req?.history.find((e) => e.event === 'outcome_set')).toMatchObject({ by: 'user', outcome: 'confirmed_erased' });
  });

  it('contains no id, token, hash, Gmail or thread id, and nothing from a reply', async () => {
    const a = await actor(h, 'exp-clean');
    const r = await sentRequest(a, 'Clean Shop');
    const raw = (await exportOf(a.s)).body;
    const ids = (await t.owner.query<{ thread_id: string; sent_message_id: string; sent_rfc_message_id: string }>('SELECT thread_id, sent_message_id, sent_rfc_message_id FROM requests WHERE id = $1', [r.id])).rows[0];
    for (const secret of [r.id, r.ucId, r.approvedHash, a.s.userId, a.inboxId, ids?.thread_id, ids?.sent_message_id, ids?.sent_rfc_message_id]) {
      expect(secret, 'a value that must not be in the file').toBeTruthy();
      expect(raw.includes(String(secret)), `the file must not contain ${String(secret)}`).toBe(false);
    }
    expect(raw).not.toMatch(/\b(?:usr|inb|cmp|ucm|req|drf|evt|rpl|fup|ses)_[0-9A-HJKMNP-TV-Z]{26}\b/);
    expect(raw).not.toMatch(/\b[0-9a-f]{64}\b/);
    expect(raw).not.toMatch(/token|secret|password/i);
  });

  it('gives a follow-up with its own approved text, and the latest draft marked not approved when none was approved', async () => {
    const a = await actor(h, 'exp-follow');
    const r = await sentRequest(a, 'Slow Shop');
    const fup = newId('followup');
    const approvedHash = 'a'.repeat(64);
    await t.owner.query(`INSERT INTO request_followups (id, request_id, sequence, status, approved_hash, sent_at) VALUES ($1, $2, 1, 'approved', $3, NULL)`, [fup, r.id, approvedHash]);
    await t.owner.query(
      `INSERT INTO request_drafts (id, request_id, version, followup_id, to_email, subject, body, draft_hash, created_by)
       VALUES ($1, $3, 1, $4, 'privacy@example.com', 'Following up', 'First follow-up wording.', $5, 'template'),
              ($2, $3, 2, $4, 'privacy@example.com', 'Following up', 'Approved follow-up wording.', $6, 'user')`,
      [newId('draft'), newId('draft'), r.id, fup, 'b'.repeat(64), approvedHash],
    );
    const unapproved = await a.seed({ name: 'Draft Shop' });
    await h.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(a.s), payload: { userCompanyIds: [unapproved.ucId] } });

    const data = (await exportOf(a.s)).json<DataExport>();
    const slow = data.requests.find((x) => x.company === 'Slow Shop');
    expect(slow?.followups).toEqual([{ number: 1, status: 'approved', sentAt: null, text: { approved: true, to: 'privacy@example.com', subject: 'Following up', body: 'Approved follow-up wording.' } }]);
    const draft = data.requests.find((x) => x.company === 'Draft Shop');
    expect(draft).toMatchObject({ status: 'drafted', sentAt: null, outcome: null });
    expect(draft?.text?.approved).toBe(false);
  });

  it('keeps a closed request’s last reported answer', async () => {
    const a = await actor(h, 'exp-closed');
    const r = await sentRequest(a, 'Closed Shop');
    await h.app.inject({ method: 'PUT', url: `/v1/requests/${r.id}/outcome`, headers: authed(a.s), payload: { outcome: 'refused' } });
    await t.owner.query(`UPDATE requests SET status = 'closed' WHERE id = $1`, [r.id]);
    expect((await exportOf(a.s)).json<DataExport>().requests[0]).toMatchObject({ status: 'closed', outcome: 'refused' });
  });

  it('holds only the signed-in person’s data', async () => {
    const a = await actor(h, 'exp-mine');
    const b = await actor(h, 'exp-theirs');
    await sentRequest(a, 'Mine Shop');
    await sentRequest(b, 'Their Shop');
    const data = (await exportOf(a.s)).json<DataExport>();
    expect(data.companies.map((c) => c.name)).toEqual(['Mine Shop']);
    expect(data.requests.map((x) => x.company)).toEqual(['Mine Shop']);
    expect(JSON.stringify(data)).not.toContain('Their Shop');
  });

  it('works for someone with nothing yet', async () => {
    const a = await actor(h, 'exp-empty');
    expect((await exportOf(a.s)).json<DataExport>()).toMatchObject({ companies: [], requests: [] });
  });

  it('records that a download happened, without what was in it', async () => {
    const a = await actor(h, 'exp-audit');
    await sentRequest(a, 'Audited Shop');
    await exportOf(a.s);
    expect(await auditRows(a.s.userId)).toEqual([{ action: 'account.data_exported', target_id: a.s.userId, reason: null }]);
  });

  it('works while deletion is pending, since Your data is the one place that still works then', async () => {
    const a = await actor(h, 'exp-pending');
    await sentRequest(a, 'Pending Shop');
    expect((await h.app.inject({ method: 'DELETE', url: '/v1/me', headers: authed(a.s) })).statusCode).toBe(202);
    const res = await exportOf(a.s);
    expect(res.statusCode).toBe(200);
    expect(res.json<DataExport>().requests.map((x) => x.company)).toEqual(['Pending Shop']);
  });

  it('needs a session', async () => {
    expect((await h.app.inject({ method: 'GET', url: '/v1/me/export' })).statusCode).toBe(401);
  });

  it('is limited per person', async () => {
    const limited = await buildHarness(t, { sender: { kind: 'ready', sender }, exportRateLimitPerMinute: 2 });
    try {
      const a = await actor(limited, 'exp-limit');
      const b = await actor(limited, 'exp-limit-other');
      expect((await exportOf(a.s, limited)).statusCode).toBe(200);
      expect((await exportOf(a.s, limited)).statusCode).toBe(200);
      const third = await exportOf(a.s, limited);
      expect(third.statusCode).toBe(429);
      expect(third.json()).toMatchObject({ code: 'rate_limited' });
      expect((await exportOf(b.s, limited)).statusCode).toBe(200);
    } finally {
      await limited.app.close();
    }
  });
});
