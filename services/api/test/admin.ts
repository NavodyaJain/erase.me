import type pg from 'pg';
import { newId } from '../src/common/ids.js';
import { totpAt } from '../src/modules/admin/totp.js';
import { ADMIN_ORIGIN, type Harness } from './harness.js';

/** Over plain http in tests the admin cookie has no `__Host-` prefix. */
export const ADMIN_COOKIE = 'erase_admin';

export interface AdminSession {
  cookie: string;
  csrf: string;
  adminId: string;
  /** The authenticator secret, so a later sign-in can make codes. */
  secret: string;
}

const cookieValue = (setCookie: string | string[] | undefined, name: string): string | undefined => {
  const all = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const hit = all.find((c) => c.startsWith(`${name}=`));
  return hit?.split(';')[0]?.slice(name.length + 1);
};

export const adminHeaders = (a: { cookie: string; csrf: string }) => ({ cookie: a.cookie, 'x-csrf-token': a.csrf, origin: ADMIN_ORIGIN });

/** Adds a staff member straight into the database, as the owner role would through the command line. */
export async function addAdmin(owner: pg.Client, email: string, role: 'owner' | 'operator' | 'support' = 'owner'): Promise<string> {
  const id = newId('adminUser');
  await owner.query('INSERT INTO admin_users (id, email, role) VALUES ($1, $2, $3)', [id, email.toLowerCase(), role]);
  return id;
}

/** Google part only. Returns the pending cookie and where the browser was sent. */
export async function adminGoogleStep(h: Harness, who: { email: string; sub: string; name?: string }, code = `admin-${who.sub}-${Math.random().toString(36).slice(2)}`) {
  h.adminGoogle.grant(code, who);
  const start = await h.app.inject({ method: 'GET', url: '/v1/admin/auth/google/start' });
  const state = h.adminGoogle.lastAuthorization?.state ?? '';
  const stateCookie = cookieValue(start.headers['set-cookie'], 'erase_admin_oauth_state') ?? '';
  const cb = await h.app.inject({
    method: 'GET',
    url: `/v1/admin/auth/google/callback?code=${code}&state=${state}`,
    headers: { cookie: `erase_admin_oauth_state=${stateCookie}` },
  });
  const token = cookieValue(cb.headers['set-cookie'], ADMIN_COOKIE);
  return { location: String(cb.headers.location), cookie: token ? `${ADMIN_COOKIE}=${token}` : undefined, setCookie: cb.headers['set-cookie'] };
}

export async function adminMe(h: Harness, cookie: string) {
  return h.app.inject({ method: 'GET', url: '/v1/admin/me', headers: { cookie } });
}

/**
 * The whole admin sign-in: Google, then the authenticator (set up first if needed, or with `secret` from an earlier
 * sign-in). Moves the harness clock on 30 seconds first, so each sign-in has a fresh code.
 */
export async function adminSignIn(h: Harness, who: { email: string; sub: string; name?: string }, secret?: string): Promise<AdminSession> {
  h.clock.now = new Date(h.clock.now.getTime() + 30_000);
  const g = await adminGoogleStep(h, who);
  if (!g.cookie) throw new Error(`admin google step failed: ${g.location}`);
  const me = (await adminMe(h, g.cookie)).json<{ id: string; csrfToken: string }>();
  let key = secret;
  if (!key) {
    const enrol = await h.app.inject({ method: 'POST', url: '/v1/admin/auth/totp/enroll', headers: adminHeaders({ cookie: g.cookie, csrf: me.csrfToken }) });
    if (enrol.statusCode !== 200) throw new Error(`enrol failed: ${enrol.body}`);
    key = enrol.json<{ secret: string }>().secret;
  }
  const verify = await h.app.inject({
    method: 'POST',
    url: '/v1/admin/auth/totp/verify',
    headers: adminHeaders({ cookie: g.cookie, csrf: me.csrfToken }),
    payload: { code: totpAt(key, h.clock.now.getTime()) },
  });
  const token = cookieValue(verify.headers['set-cookie'], ADMIN_COOKIE);
  if (verify.statusCode !== 200 || !token) throw new Error(`verify failed: ${verify.body}`);
  const cookie = `${ADMIN_COOKIE}=${token}`;
  const active = (await adminMe(h, cookie)).json<{ id: string; csrfToken: string }>();
  return { cookie, csrf: active.csrfToken, adminId: active.id, secret: key };
}
