// The local contacts file (roadmap 1.9). Fictional companies only: nothing here is a real contact.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { actorFactory, type Actor } from '../../../test/actors.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { authed, buildHarness, type Harness } from '../../../test/harness.js';
import { newId } from '../../common/ids.js';
import { createDb, type DbHandle } from '../../db/client.js';
import { FakeGmailSender } from '../requests/sender.js';
import { createCompaniesRepository } from './companies.repository.js';
import { parseContactsFile } from './contacts-file.js';

const today = new Date().toISOString().slice(0, 10);
const row = (over: Record<string, unknown> = {}) => ({
  company: 'Sample Mail Co', domain: 'samplemail.example', category: 'Software', channel: 'email', email: 'privacy@example.com', form_url: null,
  source_url: 'https://example.com/privacy', source_note: 'Privacy page', found_on: today, status: 'auto_found', notes: '', ...over,
});
const file = (contacts: unknown[], extra: Record<string, unknown> = {}) => JSON.stringify({ _about: 'test', contacts, needs_manual_check: [], ...extra });

describe('reading the file', () => {
  it('maps a row, with the company, the contact and where it came from', () => {
    expect(parseContactsFile(file([row()]))).toEqual({
      rejected: 0,
      contacts: [{ name: 'Sample Mail Co', domain: 'samplemail.example', category: 'saas', channel: 'email', email: 'privacy@example.com', formUrl: null, sourceUrl: 'https://example.com/privacy', sourceNote: 'Privacy page', foundOn: today, status: 'auto_found', fictional: true }],
    });
  });

  it.each([
    ['no source page', { source_url: undefined }],
    ['no date found', { found_on: undefined }],
    ['neither', { source_url: null, found_on: null }],
    ['a status that is not verified or auto_found', { status: 'needs_manual_check' }],
    ['an email channel with no address', { email: null }],
    ['a lender, held back until the records rules (roadmap 2.2)', { category: 'wallet_payments' }],
  ])('rejects a row with %s', (_name, over) => {
    expect(parseContactsFile(file([row(over)]))).toEqual({ contacts: [], rejected: 1 });
  });

  it('never reads the rows listed for a manual check', () => {
    expect(parseContactsFile(file([], { needs_manual_check: [row()] }))).toEqual({ contacts: [], rejected: 0 });
  });

  it('keeps a form contact as a form, using the source page when it has no address of its own', () => {
    const [form, inApp] = parseContactsFile(file([row({ channel: 'web_form', email: null, form_url: 'https://example.com/form' }), row({ channel: 'in_app_form', email: null })])).contacts;
    expect(form).toMatchObject({ channel: 'web_form', email: null, formUrl: 'https://example.com/form' });
    expect(inApp).toMatchObject({ channel: 'web_form', email: null, formUrl: 'https://example.com/privacy' });
  });

  it('is kept out of git', () => {
    const root = fileURLToPath(new URL('../../../../../', import.meta.url));
    // Exits non-zero, and throws, if the path is not ignored. The file need not exist.
    expect(() => execFileSync('git', ['check-ignore', '-q', 'data/contacts/local/test-inbox-contacts.json'], { cwd: root })).not.toThrow();
    expect(execFileSync('git', ['ls-files', 'data/contacts'], { cwd: root }).toString()).toBe('');
  });
});

describe('the loaded contacts', () => {
  let t: TestDb;
  let h: Harness;
  let db: DbHandle;
  const sender = new FakeGmailSender(true);
  const actor = actorFactory(() => t);
  beforeAll(async () => {
    t = await createTestDb();
    h = await buildHarness(t, { sender: { kind: 'ready', sender } });
    db = createDb(t.appUrl, () => undefined);
  });
  afterAll(async () => {
    await db.close();
    await h.app.close();
    await t.drop();
  });

  /** A company a scan found, with no contact, that the file then names by its domain. */
  async function found(a: Actor, domain: string, over: Record<string, unknown> = {}) {
    const c = await a.seed({ contact: 'none', domainOverride: domain });
    await createCompaniesRepository(db.db).syncContacts(parseContactsFile(file([row({ domain, ...over })])).contacts);
    return c;
  }
  const list = async (a: Actor) => (await h.app.inject({ method: 'GET', url: '/v1/companies', headers: { cookie: a.s.cookie } })).json<{ companies: Array<{ id: string; company: string; contact: Record<string, unknown> | null }> }>().companies;
  async function draft(a: Actor, ucId: string) {
    const created = (await h.app.inject({ method: 'POST', url: '/v1/requests/drafts', headers: authed(a.s), payload: { userCompanyIds: [ucId] } })).json<{ results: Array<{ outcome: string; requestId: string }> }>().results[0] as { outcome: string; requestId: string };
    const view = async () => (await h.app.inject({ method: 'GET', url: `/v1/requests/${created.requestId}`, headers: { cookie: a.s.cookie } })).json<{ draft: { hash: string; subject: string; body: string; to: string }; contact: Record<string, unknown>; blockers: Array<{ code: string }>; canMarkSubmitted: boolean }>();
    const v = await view();
    await h.app.inject({ method: 'PATCH', url: `/v1/requests/${created.requestId}/draft`, headers: authed(a.s), payload: { baseHash: v.draft.hash, subject: v.draft.subject, body: v.draft.body.split('\n').filter((l) => !l.startsWith('[OPEN')).join('\n') } });
    return { ...created, view: await view() };
  }
  const approve = (a: Actor, id: string, draftHash: string) => h.app.inject({ method: 'POST', url: `/v1/requests/${id}/approve`, headers: authed(a.s), payload: { draftHash } });

  it('matches a scanned company by domain and shows where the contact came from', async () => {
    const a = await actor(h, 'cf1');
    const c = await found(a, 'match-me.example', { company: 'Matched Co' });
    expect(await list(a)).toEqual([expect.objectContaining({ id: c.ucId, company: 'Matched Co', contact: expect.objectContaining({ sourceUrl: 'https://example.com/privacy', foundOn: today, reviewed: false }) })]);
    const { rows } = await t.owner.query('SELECT id FROM companies WHERE $1 = ANY (domains)', ['match-me.example']);
    expect(rows).toHaveLength(1);
  });

  it('drafts to an unchecked contact, and never approves or sends to it', async () => {
    const a = await actor(h, 'cf2');
    const c = await found(a, 'unchecked.example');
    const r = await draft(a, c.ucId);
    expect(r.outcome).toBe('created');
    expect(r.view.draft.to).toBe('privacy@example.com');
    expect(r.view.contact).toMatchObject({ sourceUrl: 'https://example.com/privacy', foundOn: today, reviewed: false });
    expect(r.view.blockers.map((b) => b.code)).toContain('contact_unreviewed');
    expect((await approve(a, r.requestId, r.view.draft.hash)).json()).toMatchObject({ code: 'contact_unreviewed' });
  });

  it.each([
    [179, false, 200],
    [180, true, 200],
    [364, true, 200],
    [365, true, 409],
  ])('a checked contact %i days old: check due %s, approval answers %i', async (age, due, status) => {
    const a = await actor(h, `cf-age-${age}`);
    const checked = new Date(h.clock.now.getTime() - age * 86_400_000).toISOString().slice(0, 10); // by the app's clock
    const c = await found(a, `age-${age}.example`, { status: 'verified', found_on: checked });
    const r = await draft(a, c.ucId);
    expect(r.view.contact).toMatchObject({ reviewed: true, dueForCheck: due });
    const res = await approve(a, r.requestId, r.view.draft.hash);
    expect(res.statusCode).toBe(status);
    if (status === 409) expect(res.json()).toMatchObject({ code: 'contact_stale' });
  });

  it('does not send a form contact: it gives the page to use', async () => {
    const a = await actor(h, 'cf3');
    const c = await found(a, 'form-only.example', { channel: 'in_app_form', email: null, status: 'verified' });
    const r = await draft(a, c.ucId);
    expect(r.outcome).toBe('use_form');
    expect(r.view.contact).toMatchObject({ channel: 'web_form', formUrl: 'https://example.com/privacy' });
    expect((await approve(a, r.requestId, r.view.draft.hash)).json()).toMatchObject({ code: 'use_form' });
    const send = await h.app.inject({ method: 'POST', url: `/v1/requests/${r.requestId}/send`, headers: { ...authed(a.s), 'idempotency-key': newId('request') } });
    expect(send.statusCode).toBe(409);
    expect(sender.calls).toBe(0);
  });

  it('gives a must-keep company no contact', async () => {
    const a = await actor(h, 'cf4');
    await a.seed({ contact: 'none', domainOverride: 'keeper.example', mustKeep: true });
    await createCompaniesRepository(db.db).syncContacts(parseContactsFile(file([row({ domain: 'keeper.example' })])).contacts);
    expect((await list(a))[0]?.contact).toBeNull();
  });
});
