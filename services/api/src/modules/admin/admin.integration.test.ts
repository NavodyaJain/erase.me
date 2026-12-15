import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { totpAt } from './totp.js';
import { createTestDb, type TestDb } from '../../../test/db-helper.js';
import { ADMIN_COOKIE, addAdmin, adminGoogleStep, adminHeaders, adminMe, adminSignIn } from '../../../test/admin.js';
import { ADMIN_ORIGIN, authed, buildHarness, signIn, type Harness } from '../../../test/harness.js';
import { createAdminRepository } from './admin.repository.js';
import { runAdminCommand } from './admin-commands.js';
import { createAuditRepository } from '../audit/audit.repository.js';
import { newId } from '../../common/ids.js';

/** Admin sign-in with a second factor, roles and the audit log (roadmap 3.1), and the IP allowlist in the API (3.8). */

let t: TestDb;
let h: Harness;
let n = 0;
const HEADER = 'id,at,actorType,actorId,role,action,targetType,targetId,reason,ip,requestId';
const who = (label: string) => ({ email: `${label}-${++n}@example.com`, sub: `g-admin-${label}-${n}`, name: `Staff ${label}` });
const audit = async (action: string) =>
  (await t.owner.query<{ actor_id: string | null; role: string | null; ip: string | null; target_id: string | null; reason: string | null }>(
    'SELECT actor_id, role, host(ip) AS ip, target_id, reason FROM audit_log WHERE action = $1 ORDER BY id',
    [action],
  )).rows;

beforeAll(async () => {
  t = await createTestDb();
  h = await buildHarness(t);
});
afterAll(async () => {
  await h.app.close();
  await t.drop();
});

describe('signing in', () => {
  it('needs the address on the admin list', async () => {
    const stranger = who('stranger');
    const g = await adminGoogleStep(h, stranger);
    expect(g.location).toBe(`${ADMIN_ORIGIN}/sign-in?auth_error=not_allowed`);
    expect(g.cookie).toBeUndefined();
    const refused = await audit('admin.sign_in_refused');
    expect(refused.at(-1)).toMatchObject({ actor_id: null, target_id: null, ip: '127.0.0.1' });
  });

  it('sets up the authenticator at the first sign-in, then needs a code every time', async () => {
    const owner = who('owner');
    const id = await addAdmin(t.owner, owner.email);

    const g = await adminGoogleStep(h, owner);
    expect(g.location).toBe(`${ADMIN_ORIGIN}/sign-in?step=enroll`);
    const set = ([] as string[]).concat(g.setCookie ?? []).find((c) => c.startsWith(`${ADMIN_COOKIE}=`)) ?? '';
    expect(set).toContain('SameSite=Strict');
    expect(set).toContain('HttpOnly');
    expect(set).not.toContain('Domain=');
    const pending = g.cookie as string;

    const me = await adminMe(h, pending);
    expect(me.json()).toMatchObject({ id, role: 'owner', stage: 'pending_2fa', secondFactor: 'not_set_up' });
    const csrf = me.json<{ csrfToken: string }>().csrfToken;

    // Nothing but the second factor works yet.
    expect((await h.app.inject({ method: 'GET', url: '/v1/admin/audit', headers: { cookie: pending } })).json()).toMatchObject({ code: 'second_factor_required' });

    const verifyEarly = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie: pending, csrf }), payload: { code: '123456' } });
    expect(verifyEarly.json()).toMatchObject({ code: 'totp_not_enrolled' });

    const enrol = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/enroll', headers: adminHeaders({ cookie: pending, csrf }) });
    expect(enrol.statusCode).toBe(200);
    const { secret, otpauthUri } = enrol.json<{ secret: string; otpauthUri: string }>();
    expect(otpauthUri).toContain(`secret=${secret}`);
    // The secret is stored sealed, never as it is.
    const row = (await t.owner.query<{ totp_ciphertext: string }>('SELECT totp_ciphertext FROM admin_users WHERE id = $1', [id])).rows[0];
    expect(row?.totp_ciphertext).not.toContain(secret);

    const code = totpAt(secret, h.clock.now.getTime());
    const ok = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie: pending, csrf }), payload: { code } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toEqual({ stage: 'active', expiresAt: new Date(h.clock.now.getTime() + 8 * 3600_000).toISOString() });

    // The pending token is replaced: the old cookie is worthless now.
    expect((await adminMe(h, pending)).statusCode).toBe(401);
    const active = `${ADMIN_COOKIE}=${String(([] as string[]).concat(ok.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${ADMIN_COOKIE}=`))).split(';')[0]?.slice(ADMIN_COOKIE.length + 1)}`;
    expect((await adminMe(h, active)).json()).toMatchObject({ stage: 'active', secondFactor: 'set_up' });

    expect((await audit('admin.totp.enrolled')).map((r) => r.target_id)).toContain(id);
    expect((await audit('admin.sign_in')).at(-1)).toMatchObject({ actor_id: id, role: 'owner', ip: '127.0.0.1' });

    // The same code cannot be used again, even on a fresh sign-in in the same 30 seconds.
    const again = await adminGoogleStep(h, owner);
    expect(again.location).toBe(`${ADMIN_ORIGIN}/sign-in?step=verify`);
    const csrf2 = (await adminMe(h, again.cookie as string)).json<{ csrfToken: string }>().csrfToken;
    const replay = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie: again.cookie as string, csrf: csrf2 }), payload: { code } });
    expect(replay.json()).toMatchObject({ code: 'totp_invalid' });
    // And once set up it cannot be replaced from a sign-in.
    const reEnrol = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/enroll', headers: adminHeaders({ cookie: again.cookie as string, csrf: csrf2 }) });
    expect(reEnrol.json()).toMatchObject({ code: 'totp_already_enrolled' });
  });

  it('ends the sign-in after five wrong codes', async () => {
    const owner = who('locked');
    await addAdmin(t.owner, owner.email);
    const first = await adminSignIn(h, owner);
    const g = await adminGoogleStep(h, owner);
    const cookie = g.cookie as string;
    const csrf = (await adminMe(h, cookie)).json<{ csrfToken: string }>().csrfToken;
    const right = totpAt(first.secret, h.clock.now.getTime() + 30_000);
    const wrong = right === '000000' ? '111111' : '000000';
    for (let i = 1; i <= 4; i++) {
      const r = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie, csrf }), payload: { code: wrong } });
      expect(r.json(), `try ${i}`).toMatchObject({ code: 'totp_invalid' });
    }
    const fifth = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie, csrf }), payload: { code: wrong } });
    expect(fifth.statusCode).toBe(401);
    expect(fifth.json()).toMatchObject({ code: 'totp_locked' });
    expect(String(fifth.headers['set-cookie'])).toContain('Max-Age=0');
    // Even the right code is no use on that session now.
    const after = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/verify', headers: adminHeaders({ cookie, csrf }), payload: { code: right } });
    expect(after.json()).toMatchObject({ code: 'unauthorized' });
    expect((await audit('admin.totp.locked')).length).toBeGreaterThan(0);
  });

  it('refuses a different Google account at an address that is already tied to one', async () => {
    const owner = who('tied');
    await addAdmin(t.owner, owner.email);
    await adminSignIn(h, owner);
    const g = await adminGoogleStep(h, { ...owner, sub: 'g-someone-else' });
    expect(g.location).toBe(`${ADMIN_ORIGIN}/sign-in?auth_error=not_allowed`);
  });

  it('expires 8 hours after the second factor, and is never extended', async () => {
    const owner = who('expiry');
    await addAdmin(t.owner, owner.email);
    const s = await adminSignIn(h, owner);
    h.clock.now = new Date(h.clock.now.getTime() + 7 * 3600_000);
    expect((await adminMe(h, s.cookie)).statusCode).toBe(200);
    h.clock.now = new Date(h.clock.now.getTime() + 3600_000 + 1000);
    expect((await adminMe(h, s.cookie)).statusCode).toBe(401);
  });

  it('signs out', async () => {
    const owner = who('logout');
    await addAdmin(t.owner, owner.email);
    const s = await adminSignIn(h, owner);
    expect((await h.app.inject({ method: 'POST', url: '/v1/admin/auth/logout', headers: { cookie: s.cookie } })).json()).toMatchObject({ code: 'forbidden' });
    expect((await h.app.inject({ method: 'POST', url: '/v1/admin/auth/logout', headers: adminHeaders(s) })).statusCode).toBe(204);
    expect((await adminMe(h, s.cookie)).statusCode).toBe(401);
  });
});

describe('user and admin sessions never cross', () => {
  it('a user cookie is not an admin cookie, and the reverse', async () => {
    const user = await signIn(h, { email: 'cross-user@example.test', sub: 'g-cross-user' });
    expect((await adminMe(h, user.cookie)).statusCode).toBe(401);
    expect((await h.app.inject({ method: 'GET', url: '/v1/admin/me', headers: { cookie: user.cookie.replace('erase_session=', `${ADMIN_COOKIE}=`) } })).statusCode).toBe(401);

    const owner = who('cross');
    await addAdmin(t.owner, owner.email);
    const s = await adminSignIn(h, owner);
    expect((await h.app.inject({ method: 'GET', url: '/v1/me', headers: { cookie: s.cookie } })).statusCode).toBe(401);
    expect((await h.app.inject({ method: 'GET', url: '/v1/me', headers: { cookie: s.cookie.replace(`${ADMIN_COOKIE}=`, 'erase_session=') } })).statusCode).toBe(401);
    // An admin call from the user web app's origin is refused, and the user CSRF token is not the admin one.
    expect((await h.app.inject({ method: 'POST', url: '/v1/admin/auth/logout', headers: { ...adminHeaders(s), origin: 'http://localhost:3000' } })).statusCode).toBe(403);
    expect(s.csrf).not.toBe(user.csrf);
    expect((await h.app.inject({ method: 'POST', url: '/v1/auth/logout', headers: { ...authed(user), cookie: s.cookie } })).statusCode).toBe(401);
  });

  it('answers CORS for the admin app on admin routes only', async () => {
    const pre = await h.app.inject({ method: 'OPTIONS', url: '/v1/admin/me', headers: { origin: ADMIN_ORIGIN } });
    expect(pre.headers['access-control-allow-origin']).toBe(ADMIN_ORIGIN);
    const userRoute = await h.app.inject({ method: 'OPTIONS', url: '/v1/me', headers: { origin: ADMIN_ORIGIN } });
    expect(userRoute.headers['access-control-allow-origin']).toBeUndefined();
    const fromWeb = await h.app.inject({ method: 'OPTIONS', url: '/v1/admin/me', headers: { origin: 'http://localhost:3000' } });
    expect(fromWeb.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('roles', () => {
  it('lets only an owner see the audit log and manage staff', async () => {
    const owner = who('role-owner');
    await addAdmin(t.owner, owner.email);
    const o = await adminSignIn(h, owner);

    const op = who('role-operator');
    const added = await h.app.inject({ method: 'POST', url: '/v1/admin/admins', headers: adminHeaders(o), payload: { email: op.email.toUpperCase(), role: 'operator' } });
    expect(added.statusCode).toBe(201);
    const opId = added.json<{ admin: { id: string; email: string } }>().admin.id;
    expect(added.json<{ admin: { email: string } }>().admin.email).toBe(op.email);
    expect((await h.app.inject({ method: 'POST', url: '/v1/admin/admins', headers: adminHeaders(o), payload: { email: op.email, role: 'support' } })).json()).toMatchObject({ code: 'admin_exists' });

    const s = await adminSignIn(h, op);
    for (const [method, url] of [['GET', '/v1/admin/audit'], ['GET', '/v1/admin/admins']] as const) {
      expect((await h.app.inject({ method, url, headers: { cookie: s.cookie } })).json(), url).toMatchObject({ code: 'forbidden' });
    }
    expect((await h.app.inject({ method: 'POST', url: '/v1/admin/admins', headers: adminHeaders(s), payload: { email: 'x@example.com', role: 'owner' } })).json()).toMatchObject({ code: 'forbidden' });
    expect((await adminMe(h, s.cookie)).json()).toMatchObject({ role: 'operator', stage: 'active' });

    // Changing someone else: role, then disable (their session ends at once).
    const toSupport = await h.app.inject({ method: 'PATCH', url: `/v1/admin/admins/${opId}`, headers: adminHeaders(o), payload: { role: 'support' } });
    expect(toSupport.json()).toMatchObject({ admin: { role: 'support' } });
    expect((await audit('admin.admin.role_changed')).at(-1)).toMatchObject({ target_id: opId, reason: 'operator to support', role: 'owner' });
    expect((await h.app.inject({ method: 'PATCH', url: `/v1/admin/admins/${opId}`, headers: adminHeaders(o), payload: { status: 'disabled' } })).json()).toMatchObject({ admin: { status: 'disabled' } });
    expect((await adminMe(h, s.cookie)).statusCode).toBe(401);
    expect((await adminGoogleStep(h, op)).location).toBe(`${ADMIN_ORIGIN}/sign-in?auth_error=not_allowed`);

    // Nobody changes their own access; nothing to change is a validation error.
    expect((await h.app.inject({ method: 'PATCH', url: `/v1/admin/admins/${o.adminId}`, headers: adminHeaders(o), payload: { role: 'support' } })).json()).toMatchObject({ code: 'cannot_change_self' });
    expect((await h.app.inject({ method: 'PATCH', url: `/v1/admin/admins/${opId}`, headers: adminHeaders(o), payload: {} })).json()).toMatchObject({ code: 'validation_failed' });
    expect((await h.app.inject({ method: 'PATCH', url: '/v1/admin/admins/adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA', headers: adminHeaders(o), payload: { role: 'support' } })).json()).toMatchObject({ code: 'not_found' });
  });

  it('clears a lost authenticator so the person sets it up again', async () => {
    const owner = who('reset-owner');
    await addAdmin(t.owner, owner.email);
    const o = await adminSignIn(h, owner);
    const other = who('reset-other');
    const otherId = await addAdmin(t.owner, other.email, 'support');
    const s = await adminSignIn(h, other);
    const res = await h.app.inject({ method: 'PATCH', url: `/v1/admin/admins/${otherId}`, headers: adminHeaders(o), payload: { resetSecondFactor: true } });
    expect(res.json()).toMatchObject({ admin: { secondFactor: 'not_set_up' } });
    expect((await adminMe(h, s.cookie)).statusCode).toBe(401);
    expect((await adminGoogleStep(h, other)).location).toBe(`${ADMIN_ORIGIN}/sign-in?step=enroll`);
  });
});

describe('the audit log', () => {
  it('records the look itself before returning, and pages newest first', async () => {
    const owner = who('auditor');
    await addAdmin(t.owner, owner.email);
    const o = await adminSignIn(h, owner);
    const first = await h.app.inject({ method: 'GET', url: '/v1/admin/audit?limit=2', headers: { cookie: o.cookie } });
    expect(first.statusCode).toBe(200);
    const page = first.json<{ entries: Array<{ id: string; action: string; actorId: string }>; nextBefore: string | null }>();
    expect(page.entries).toHaveLength(2);
    expect(page.entries[0]).toMatchObject({ action: 'admin.audit.viewed', actorId: o.adminId });
    expect(page.nextBefore).toBe(page.entries[1]?.id);
    const next = await h.app.inject({ method: 'GET', url: `/v1/admin/audit?limit=2&before=${page.nextBefore}`, headers: { cookie: o.cookie } });
    const older = next.json<{ entries: Array<{ id: string }> }>().entries;
    expect(older.every((e) => e.id < (page.nextBefore as string))).toBe(true);

    const filtered = await h.app.inject({ method: 'GET', url: `/v1/admin/audit?action=admin.sign_in&actorId=${o.adminId}`, headers: { cookie: o.cookie } });
    expect(filtered.json<{ entries: Array<{ action: string }> }>().entries.map((e) => e.action)).toEqual(['admin.sign_in']);
    expect((await h.app.inject({ method: 'GET', url: '/v1/admin/audit?limit=500', headers: { cookie: o.cookie } })).json()).toMatchObject({ code: 'validation_failed' });
  });

  it('exports a range of days as CSV, oldest first, after recording the export', async () => {
    const owner = who('exporter');
    await addAdmin(t.owner, owner.email);
    const o = await adminSignIn(h, owner);
    // A row whose values a spreadsheet would read as a formula, with a comma and quotes.
    await t.owner.query(
      "INSERT INTO audit_log (id, actor_type, action, target_type, target_id, reason) VALUES ($1, 'system', 'export.test.formula', 'user', $2, $3)",
      [newId('audit'), '=HYPERLINK("x")', 'one, "two"'],
    );
    // Entries carry the database's time, so the range is around the real day, not the test clock.
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const range = `from=${day(-1)}&to=${day(1)}`;

    const res = await h.app.inject({ method: 'GET', url: `/v1/admin/audit/export?${range}`, headers: { cookie: o.cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['content-disposition']).toBe(`attachment; filename="erase-me-audit-${day(-1)}-to-${day(1)}.csv"`);
    const lines = res.body.split('\r\n');
    expect(lines[0]).toBe(HEADER);
    expect(lines.at(-1)).toBe('');
    const ids = lines.slice(1, -1).map((l) => l.split(',')[0] as string);
    expect(ids.length).toBeGreaterThan(3);
    expect([...ids].sort()).toEqual(ids); // oldest first
    expect(lines.find((l) => l.includes('export.test.formula'))).toContain(`,user,"'=HYPERLINK(""x"")","one, ""two""",,`);
    expect(lines.at(-2)).toContain(`,admin,${o.adminId},owner,admin.audit.exported,,,${day(-1)} to ${day(1)},127.0.0.1,`);
    expect((await audit('admin.audit.exported')).at(-1)).toMatchObject({ actor_id: o.adminId, role: 'owner', reason: `${day(-1)} to ${day(1)}` });

    const filtered = await h.app.inject({ method: 'GET', url: `/v1/admin/audit/export?${range}&action=admin.sign_in&actorId=${o.adminId}`, headers: { cookie: o.cookie } });
    expect(filtered.body.split('\r\n').slice(1, -1)).toHaveLength(1);
    const old = await h.app.inject({ method: 'GET', url: '/v1/admin/audit/export?from=2020-01-01&to=2020-01-31', headers: { cookie: o.cookie } });
    expect(old.body).toBe(`${HEADER}\r\n`);

    // With no range, the 30 days up to today (by the server's clock).
    const today = h.clock.now.toISOString().slice(0, 10);
    const from = new Date(Date.parse(today) - 29 * 86_400_000).toISOString().slice(0, 10);
    const plain = await h.app.inject({ method: 'GET', url: '/v1/admin/audit/export', headers: { cookie: o.cookie } });
    expect(plain.headers['content-disposition']).toBe(`attachment; filename="erase-me-audit-${from}-to-${today}.csv"`);
  });

  it('refuses a range longer than 366 days, a range that runs backwards, other roles, and an export too large for one file', async () => {
    const owner = who('exporter2');
    await addAdmin(t.owner, owner.email);
    const o = await adminSignIn(h, owner);
    const get = (url: string, cookie = o.cookie) => h.app.inject({ method: 'GET', url, headers: { cookie } });
    expect((await get('/v1/admin/audit/export?from=2024-01-01&to=2025-01-01')).json()).toMatchObject({ code: 'validation_failed', errors: [{ path: 'from' }] });
    expect((await get('/v1/admin/audit/export?from=2025-01-01&to=2025-12-31')).statusCode).toBe(200); // 366 days in all
    expect((await get('/v1/admin/audit/export?from=2026-03-01&to=2026-02-01')).json()).toMatchObject({ code: 'validation_failed' });
    expect((await get('/v1/admin/audit/export?from=2020-01-01')).json()).toMatchObject({ code: 'validation_failed' }); // `to` is today
    expect((await get('/v1/admin/audit/export?limit=5')).json()).toMatchObject({ code: 'validation_failed' });

    const support = who('export-support');
    await addAdmin(t.owner, support.email, 'support');
    const s = await adminSignIn(h, support);
    expect((await get('/v1/admin/audit/export', s.cookie)).json()).toMatchObject({ code: 'forbidden' });

    const small = await buildHarness(t, { auditExportMaxRows: 3 });
    try {
      const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
      const big = await small.app.inject({ method: 'GET', url: `/v1/admin/audit/export?from=${day(-1)}&to=${day(1)}`, headers: { cookie: o.cookie } });
      expect(big.json()).toMatchObject({ code: 'export_too_large', status: 422 });
      expect(big.json<{ detail: string }>().detail).toContain('at most 3 entries');
    } finally {
      await small.app.close();
    }
  });

  it('never holds a staff member’s address or a code', async () => {
    const { rows } = await t.owner.query<{ row: string }>("SELECT row_to_json(a)::text AS row FROM audit_log a WHERE action LIKE 'admin.%'");
    expect(rows.length).toBeGreaterThan(10);
    for (const r of rows) {
      expect(r.row).not.toMatch(/@example\.com/);
      expect(r.row).not.toMatch(/"reason":"\d{6}"/);
    }
  });
});

describe('the IP allowlist (in the API)', () => {
  it('refuses every admin route, signed in or not, from outside it', async () => {
    const h2 = await buildHarness(t, { envOverrides: { ADMIN_IP_ALLOWLIST: '203.0.113.0/24' } });
    try {
      for (const url of ['/v1/admin/auth/google/start', '/v1/admin/me', '/v1/admin/audit', '/v1/admin/nope']) {
        const r = await h2.app.inject({ method: 'GET', url });
        if (url === '/v1/admin/nope') {
          expect(r.statusCode).toBe(404);
          continue;
        }
        expect(r.json(), url).toMatchObject({ code: 'ip_not_allowed', status: 403 });
      }
      const inside = await h2.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start', remoteAddress: '203.0.113.9' });
      expect(inside.statusCode).toBe(302);
      // User routes are not touched by it.
      expect((await h2.app.inject({ method: 'GET', url: '/v1/auth/google/start' })).statusCode).toBe(302);
    } finally {
      await h2.app.close();
    }
  });

  it('reads the caller from X-Forwarded-For only behind the configured proxies', async () => {
    const direct = await buildHarness(t, { envOverrides: { ADMIN_IP_ALLOWLIST: '203.0.113.0/24' } });
    const proxied = await buildHarness(t, { envOverrides: { ADMIN_IP_ALLOWLIST: '203.0.113.0/24', TRUST_PROXY_HOPS: '1' } });
    try {
      const spoof = { 'x-forwarded-for': '203.0.113.9' };
      expect((await direct.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start', headers: spoof })).json()).toMatchObject({ code: 'ip_not_allowed' });
      expect((await proxied.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start', headers: spoof })).statusCode).toBe(302);
      // Only the last hop is trusted: a forged address further left does not get in.
      expect((await proxied.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start', headers: { 'x-forwarded-for': '203.0.113.9, 198.51.100.1' } })).json()).toMatchObject({ code: 'ip_not_allowed' });
    } finally {
      await direct.app.close();
      await proxied.app.close();
    }
  });
});

describe('when admin is not configured', () => {
  it('sign-in answers 503', async () => {
    const off = await buildHarness(t, { envOverrides: { ADMIN_WEB_ORIGIN: '' } });
    try {
      expect((await off.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start' })).json()).toMatchObject({ code: 'admin_not_configured', status: 503 });
    } finally {
      await off.app.close();
    }
  });
});

describe('the command line', () => {
  it('adds the first owner once, and clears an authenticator', async () => {
    const t2 = await createTestDb();
    try {
      const { drizzle } = await import('drizzle-orm/node-postgres');
      const schema = await import('../../db/schema/index.js');
      const db = drizzle(t2.app, { schema }) as unknown as Parameters<typeof createAdminRepository>[0];
      const deps = { repo: createAdminRepository(db), audit: createAuditRepository(db) };
      await expect(runAdminCommand(deps, ['add-owner'])).rejects.toThrow(/Usage/);
      await expect(runAdminCommand(deps, ['add-owner', 'not-an-address'])).rejects.toThrow(/Usage/);
      expect(await runAdminCommand(deps, ['add-owner', 'First.Owner@example.com'])).toMatch(/^Added adm_\w+ as owner/);
      await expect(runAdminCommand(deps, ['add-owner', 'second@example.com'])).rejects.toThrow(/already exists/);
      expect(await runAdminCommand(deps, ['reset-2fa', 'first.owner@example.com'])).toMatch(/^Cleared the authenticator for adm_/);
      await expect(runAdminCommand(deps, ['reset-2fa', 'nobody@example.com'])).rejects.toThrow(/No admin/);
      const { rows } = await t2.owner.query<{ actor_type: string; action: string }>('SELECT actor_type, action FROM audit_log ORDER BY id');
      expect(rows).toEqual([
        { actor_type: 'system', action: 'admin.admin.added' },
        { actor_type: 'system', action: 'admin.admin.second_factor_reset' },
      ]);
    } finally {
      await t2.drop();
    }
  });
});

describe('users, requests, overview and operations (roadmap 3.2, 3.5)', () => {
  it('masks people, lets only an owner reveal them for 10 minutes, and records each look before answering', async () => {
    const { seedUser } = await import('../../../test/db-helper.js');
    const person = await seedUser(t.owner, 'masked');
    const email = (await t.owner.query<{ email: string }>('SELECT email FROM users WHERE id = $1', [person.userId])).rows[0]?.email as string;
    const ownerWho = who('support-owner');
    await addAdmin(t.owner, ownerWho.email, 'owner');
    const o = await adminSignIn(h, ownerWho);
    const supportWho = who('support-agent');
    await addAdmin(t.owner, supportWho.email, 'support');
    const s = await adminSignIn(h, supportWho);

    // Support looks a person up by exact address, and sees them masked.
    const found = await h.app.inject({ method: 'GET', url: `/v1/admin/users?email=${encodeURIComponent(email.toUpperCase())}`, headers: { cookie: s.cookie } });
    expect(found.statusCode).toBe(200);
    expect(found.json()).toEqual({ users: [{ id: person.userId, email: 'm***@e***.test', status: 'active', createdAt: expect.any(String) }] });
    expect((await audit('admin.users.looked_up')).at(-1)).toMatchObject({ actor_id: s.adminId, target_id: person.userId, reason: null });
    const detail = await h.app.inject({ method: 'GET', url: `/v1/admin/users/${person.userId}`, headers: { cookie: s.cookie } });
    expect(detail.json()).toMatchObject({ masked: true, revealedUntil: null, email: 'm***@e***.test', inboxes: [{ email: 'm***@e***.test', status: 'connected' }], companies: { active: 1 } });
    expect((await audit('admin.user.viewed')).at(-1)).toMatchObject({ actor_id: s.adminId, target_id: person.userId });

    // Support cannot reveal, see requests or operations.
    expect((await h.app.inject({ method: 'POST', url: `/v1/admin/users/${person.userId}/reveal`, headers: adminHeaders(s), payload: { reason: 'Support ticket 123' } })).json()).toMatchObject({ code: 'forbidden' });
    for (const url of ['/v1/admin/requests', '/v1/admin/overview', '/v1/admin/operations', '/v1/admin/contacts/demand', '/v1/admin/contacts/found']) {
      expect((await h.app.inject({ method: 'GET', url, headers: { cookie: s.cookie } })).json(), url).toMatchObject({ code: 'forbidden' });
    }

    // An owner reveals with a reason; the reveal is theirs alone and ends after 10 minutes.
    const revealed = await h.app.inject({ method: 'POST', url: `/v1/admin/users/${person.userId}/reveal`, headers: adminHeaders(o), payload: { reason: 'Support ticket 123' } });
    expect(revealed.statusCode).toBe(200);
    expect(revealed.json()).toMatchObject({ masked: false, email, inboxes: [{ email }] });
    expect((await audit('admin.user.revealed')).at(-1)).toMatchObject({ actor_id: o.adminId, target_id: person.userId, reason: 'Support ticket 123' });
    const again = await h.app.inject({ method: 'GET', url: `/v1/admin/users/${person.userId}`, headers: { cookie: o.cookie } });
    expect(again.json()).toMatchObject({ masked: false, email });
    expect((await audit('admin.user.viewed_revealed')).at(-1)).toMatchObject({ actor_id: o.adminId });
    expect((await h.app.inject({ method: 'GET', url: `/v1/admin/users/${person.userId}`, headers: { cookie: s.cookie } })).json()).toMatchObject({ masked: true });
    h.clock.now = new Date(h.clock.now.getTime() + 11 * 60_000);
    expect((await h.app.inject({ method: 'GET', url: `/v1/admin/users/${person.userId}`, headers: { cookie: o.cookie } })).json()).toMatchObject({ masked: true, revealedUntil: null });

    // A reason that is too short is refused, and no address is ever written to the audit log.
    expect((await h.app.inject({ method: 'POST', url: `/v1/admin/users/${person.userId}/reveal`, headers: adminHeaders(o), payload: { reason: 'because' } })).json()).toMatchObject({ code: 'validation_failed' });
    const withEmail = await t.owner.query(`SELECT count(*)::int AS n FROM audit_log WHERE reason ILIKE $1 OR target_id ILIKE $1 OR action ILIKE $1`, [`%${email}%`]);
    expect(withEmail.rows[0]).toEqual({ n: 0 });
  });

  it('shows operators requests, the overview and operations as counts, with nothing to send', async () => {
    const opWho = who('ops');
    await addAdmin(t.owner, opWho.email, 'operator');
    const op = await adminSignIn(h, opWho);
    const requests = await h.app.inject({ method: 'GET', url: '/v1/admin/requests?limit=5', headers: { cookie: op.cookie } });
    expect(requests.statusCode).toBe(200);
    expect(requests.json()).toMatchObject({ requests: expect.any(Array) });
    expect(JSON.stringify(requests.json())).not.toMatch(/@/);
    const overview = (await h.app.inject({ method: 'GET', url: '/v1/admin/overview', headers: { cookie: op.cookie } })).json<{ people: { total: number }; attention: Record<string, number> }>();
    expect(overview.people.total).toBeGreaterThan(0);
    expect(Object.keys(overview.attention).sort()).toEqual(['approvedNotSent', 'bounced', 'contactsToReview', 'failedScans', 'inboxErrors', 'pastDueNoReply', 'replyNeedsOutcome']);
    const ops = (await h.app.inject({ method: 'GET', url: '/v1/admin/operations', headers: { cookie: op.cookie } })).json<{ contacts: { discoveryEnabled: boolean } }>();
    expect(ops.contacts.discoveryEnabled).toBe(false);
    for (const action of ['admin.requests.viewed', 'admin.overview.viewed', 'admin.operations.viewed']) expect((await audit(action)).at(-1), action).toMatchObject({ actor_id: op.adminId, role: 'operator' });
    // No admin route sends anything (F11-AC2): there is no admin route under /send, /approve or /followup.
    expect(h.app.printRoutes({ commonPrefix: false })).not.toMatch(/admin[^\n]*(send|approve|followup)/);
  });
});
