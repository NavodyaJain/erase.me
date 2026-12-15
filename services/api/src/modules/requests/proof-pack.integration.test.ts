import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { actorFactory, type Actor } from '../../../test/actors.js';
import { authed, buildHarness, type Harness } from '../../../test/harness.js';
import { FakeGmailSender } from './sender.js';

/** The proof pack (ROADMAP 7.1) and the "may have to keep records" paragraph in a real draft (2.2). */

let t: TestDb;
let h: Harness;
const actor = actorFactory(() => t);

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t, { sender: { kind: 'ready', sender: new FakeGmailSender(true) } });
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});

interface View {
  request: { id: string; status: string };
  company: { mayKeepRecords: boolean };
  draft: { subject: string; body: string; hash: string };
  blockers: Array<{ code: string }>;
}

const get = (a: Actor, id: string) => h.app.inject({ method: 'GET', url: `/v1/requests/${id}`, headers: { cookie: a.s.cookie } });
const proofPack = (a: Actor, id: string) => h.app.inject({ method: 'GET', url: `/v1/requests/${id}/proof-pack`, headers: { cookie: a.s.cookie } });
const edit = async (a: Actor, id: string, body: (old: string) => string) => {
  const v = (await get(a, id)).json<View>();
  const res = await h.app.inject({ method: 'PATCH', url: `/v1/requests/${id}/draft`, headers: authed(a.s), payload: { baseHash: v.draft.hash, subject: v.draft.subject, body: body(v.draft.body) } });
  expect(res.statusCode).toBe(200);
  return res.json<View>();
};

async function draftFor(a: Actor, o: { mayKeepRecords?: boolean } = {}) {
  const c = await a.seed(o);
  const res = await h.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(a.s), payload: { userCompanyIds: [c.ucId] } });
  return res.json<{ results: Array<{ requestId: string }> }>().results[0]?.requestId as string;
}

const hashes = async (id: string) => (await t.owner.query<{ draft_hash: string }>('SELECT draft_hash FROM request_drafts WHERE request_id = $1 ORDER BY version', [id])).rows.map((r) => r.draft_hash);

describe('the proof pack', () => {
  it('is a PDF of what was approved and sent, with every version by fingerprint and nothing unapproved', async () => {
    const a = await actor(h, 'proof1');
    const id = await draftFor(a);
    // Version 2 carries a sentence the person then takes out again; only version 3 is approved and sent.
    await edit(a, id, (b) => `${b}\nA sentence that was never approved.`);
    const v3 = await edit(a, id, (b) => b.replace('\nA sentence that was never approved.', '\nThank you for your help.'));
    expect((await h.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(a.s), payload: { draftHash: v3.draft.hash } })).statusCode).toBe(200);
    const sent = await h.app.inject({ method: 'POST', url: `/v1/requests/${id}/send`, headers: { ...authed(a.s), 'idempotency-key': `key-${randomBytes(8).toString('hex')}` } });
    expect(sent.statusCode).toBe(200);

    const res = await proofPack(a, id);
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toBe(`attachment; filename="erase-me-proof-pack-${id}.pdf"`);
    expect(res.headers['cache-control']).toBe('no-store');
    const pdf = res.rawPayload.toString('latin1');
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('(privacy@example.com) Tj');
    expect(pdf).toContain(`(${v3.draft.subject}) Tj`);
    expect(pdf).toContain('(Thank you for your help.) Tj');
    expect(pdf).toContain('(Sent from your Gmail) Tj');
    expect(pdf).toContain('(You approved the draft) Tj');
    expect(pdf).not.toContain('never approved');
    const all = await hashes(id);
    expect(all).toHaveLength(3);
    for (const hash of all) expect(pdf).toContain(hash.slice(0, 32));

    const audit = await t.owner.query<{ actor_id: string; target_id: string }>("SELECT actor_id, target_id FROM audit_log WHERE action = 'request.proof_pack_downloaded'");
    expect(audit.rows).toContainEqual({ actor_id: a.s.userId, target_id: id });
  });

  it('is refused before the request is sent', async () => {
    const a = await actor(h, 'proof2');
    const id = await draftFor(a);
    const res = await proofPack(a, id);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'not_sent' });
  });

  it('is only for the person’s own request', async () => {
    const a = await actor(h, 'proof3');
    const other = await actor(h, 'proof3-other');
    const id = await draftFor(a);
    expect((await proofPack(other, id)).statusCode).toBe(404);
    expect((await h.app.inject({ method: 'GET', url: `/v1/requests/${id}/proof-pack` })).statusCode).toBe(401);
  });
});

describe('a company that may have to keep records', () => {
  it('gets the records paragraph, held as [OPEN] until the wording is signed off, so it cannot be approved yet', async () => {
    const a = await actor(h, 'records1');
    const id = await draftFor(a, { mayKeepRecords: true });
    const v = (await get(a, id)).json<View>();
    expect(v.company.mayKeepRecords).toBe(true);
    expect(v.draft.body).toMatch(/^\[OPEN: wording for a company that may have to keep records/m);
    const res = await h.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(a.s), payload: { draftHash: v.draft.hash } });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({ code: 'draft_unsafe' });
  });

  it('an ordinary company gets no such paragraph', async () => {
    const a = await actor(h, 'records2');
    const v = (await get(a, await draftFor(a))).json<View>();
    expect(v.company.mayKeepRecords).toBe(false);
    expect(v.draft.body).not.toContain('may have to keep records');
  });
});
