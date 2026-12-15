import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { parseCookies, serializeCookie } from '../../common/cookies.js';
import { AppError, Problems } from '../../common/errors.js';
import type { RateLimiter } from '../../common/rate-limit.js';
import {
  AddAdminBody,
  AdminParams,
  AdminRequestsParams,
  AdminRevealBody,
  AdminUserLookupParams,
  AdminUserParams,
  AuditExportParams,
  AuditQueryParams,
  MetricsQueryParams,
  CallbackQuery,
  TotpVerifyBody,
  UpdateAdminBody,
} from '../../contract/schemas.js';
import { AdminProblems, type AdminAuthService, type AdminCallbackOutcome, type AdminCallMeta, type AdminContext } from './admin-auth.service.js';
import type { AdminRole } from './admin.repository.js';
import { adminView, type AdminUsersService } from './admin-users.service.js';
import type { IpAllowlist } from './ip-allowlist.js';
import type { MetricsService } from '../metrics/metrics.service.js';
import type { ContactsService } from '../contacts/contacts.service.js';
import type { AdminSupportService } from './admin-support.service.js';

export const ADMIN_CSRF_HEADER = 'x-csrf-token';
const ADMIN_OAUTH_STATE_COOKIE = 'erase_admin_oauth_state';
const ADMIN_OAUTH_COOKIE_PATH = '/v1/admin/auth/google';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * The admin cookie: its own name, host-only (never a Domain attribute, whatever COOKIE_DOMAIN says), SameSite=Strict.
 * Over https it carries the `__Host-` prefix, which makes the browser enforce host-only, Secure and Path=/.
 */
export const adminCookieName = (secure: boolean): string => (secure ? '__Host-erase_admin' : 'erase_admin');

declare module 'fastify' {
  interface FastifyRequest {
    admin: AdminContext | null;
  }
}

export interface AdminRoutesDeps {
  auth: AdminAuthService;
  users: AdminUsersService;
  allowlist: IpAllowlist;
  /** Undefined when ADMIN_WEB_ORIGIN is not set: sign-in then answers 503. */
  adminOrigin: string | undefined;
  metrics: MetricsService;
  /** Users, requests, overview and operations (ROADMAP 3.2, 3.5). */
  support: AdminSupportService;
  /** The contact demand queue and found contacts (3A.1, 3A.2). */
  contacts: ContactsService;
  secure: boolean;
  limiter: RateLimiter;
}

export const adminRoutes: FastifyPluginAsync<AdminRoutesDeps> = async (app, deps) => {
  const { auth, users, allowlist, adminOrigin, secure, limiter, metrics, support, contacts } = deps;
  const sessionCookie = adminCookieName(secure);
  const meta = (request: FastifyRequest): AdminCallMeta => ({ ip: request.ip, requestId: request.id });

  // The allowlist in the API (TRD 8.1): every admin route, signed in or not, before anything else runs.
  app.addHook('onRequest', async (request) => {
    if (!allowlist.allows(request.ip)) throw AdminProblems.ipNotAllowed();
  });

  const limit = async (request: FastifyRequest): Promise<void> => {
    if (!limiter.allow(`admin:${request.ip}`)) throw Problems.tooManyRequests();
  };

  /**
   * The admin guard. `pending` routes work before the second factor (to finish it, or to sign out); every other
   * route needs an active session and, where given, one of the roles. State-changing calls need the admin CSRF
   * header and, from a browser, the admin app's origin.
   */
  const guard =
    (opts: { pending?: boolean; roles?: AdminRole[] } = {}) =>
    async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
      const ctx = await auth.authenticate(parseCookies(request.headers.cookie)[sessionCookie]);
      if (!ctx) throw Problems.unauthorized();
      if (!SAFE_METHODS.has(request.method)) {
        const origin = request.headers.origin;
        if ((origin !== undefined && origin !== adminOrigin) || request.headers[ADMIN_CSRF_HEADER] !== ctx.csrfToken) throw Problems.forbidden();
      }
      if (ctx.stage !== 'active' && !opts.pending) throw AdminProblems.secondFactorRequired();
      if (opts.pending && ctx.stage === 'active' && request.url.startsWith('/v1/admin/auth/totp/')) {
        throw Problems.conflict('invalid_transition', 'Already signed in', 'This session has already passed the second factor.');
      }
      if (opts.roles && !opts.roles.includes(ctx.admin.role)) throw Problems.forbidden();
      request.admin = ctx;
    };
  const ctxOf = (request: FastifyRequest): AdminContext => {
    if (!request.admin) throw Problems.unauthorized();
    return request.admin;
  };

  const setSession = (token: string, maxAgeSec: number) =>
    serializeCookie(sessionCookie, token, { secure, sameSite: 'Strict', maxAgeSec });
  const clearSession = () => serializeCookie(sessionCookie, '', { secure, sameSite: 'Strict', maxAgeSec: 0 });

  app.get('/v1/admin/auth/google/start', { preHandler: limit }, async (_request, reply) => {
    if (!adminOrigin) throw AdminProblems.notConfigured();
    const { url, state } = await auth.begin();
    return reply
      .header('set-cookie', serializeCookie(ADMIN_OAUTH_STATE_COOKIE, state, { secure, path: ADMIN_OAUTH_COOKIE_PATH, maxAgeSec: 600 }))
      .redirect(url, 302);
  });

  app.get('/v1/admin/auth/google/callback', { preHandler: limit }, async (request, reply) => {
    if (!adminOrigin) throw AdminProblems.notConfigured();
    const query = CallbackQuery.parse(request.query);
    const outcome = await auth.complete({
      code: query.code,
      state: query.state,
      error: query.error,
      cookieState: parseCookies(request.headers.cookie)[ADMIN_OAUTH_STATE_COOKIE],
      meta: meta(request),
    });
    const cookies = [serializeCookie(ADMIN_OAUTH_STATE_COOKIE, '', { secure, path: ADMIN_OAUTH_COOKIE_PATH, maxAgeSec: 0 })];
    if (outcome.kind === 'pending') cookies.push(setSession(outcome.sessionToken, outcome.maxAgeSec));
    return reply.header('set-cookie', cookies).redirect(adminRedirect(adminOrigin, outcome), 302);
  });

  app.post('/v1/admin/auth/totp/enroll', { preHandler: guard({ pending: true }) }, async (request) => auth.enroll(ctxOf(request), meta(request)));

  app.post('/v1/admin/auth/totp/verify', { preHandler: [limit, guard({ pending: true })] }, async (request, reply) => {
    const { code } = TotpVerifyBody.parse(request.body);
    const ctx = ctxOf(request);
    try {
      const done = await auth.verify(ctx, code, meta(request));
      return reply
        .header('set-cookie', setSession(done.sessionToken, done.maxAgeSec))
        .send({ stage: 'active', expiresAt: done.expiresAt.toISOString() });
    } catch (err) {
      // The session is gone after the fifth wrong code, so the cookie goes too.
      if (err instanceof AppError && err.code === 'totp_locked') reply.header('set-cookie', clearSession());
      throw err;
    }
  });

  app.post('/v1/admin/auth/logout', { preHandler: guard({ pending: true }) }, async (request, reply) => {
    await auth.logout(ctxOf(request), meta(request));
    return reply.header('set-cookie', clearSession()).status(204).send();
  });

  app.get('/v1/admin/me', { preHandler: guard({ pending: true }) }, async (request) => {
    const ctx = ctxOf(request);
    const v = adminView(ctx.admin);
    return { id: v.id, email: v.email, name: v.name, role: v.role, stage: ctx.stage, secondFactor: v.secondFactor, expiresAt: ctx.expiresAt.toISOString(), csrfToken: ctx.csrfToken };
  });

  const owner = guard({ roles: ['owner'] });

  app.get('/v1/admin/audit', { preHandler: owner }, async (request) => {
    const q = AuditQueryParams.parse(request.query);
    return users.auditLog(ctxOf(request), meta(request), q);
  });

  app.get('/v1/admin/audit/export', { preHandler: owner }, async (request, reply) => {
    const q = AuditExportParams.parse(request.query);
    const out = await users.exportAuditLog(ctxOf(request), meta(request), q);
    return reply
      .header('cache-control', 'no-store')
      .header('content-disposition', `attachment; filename="${out.filename}"`)
      .type('text/csv; charset=utf-8')
      .send(out.csv);
  });

  app.get('/v1/admin/metrics', { preHandler: owner }, async (request, reply) => {
    const q = MetricsQueryParams.parse(request.query);
    const ctx = ctxOf(request);
    const report = await metrics.report(q, { actorType: 'admin', actorId: ctx.admin.id, role: ctx.admin.role, ip: request.ip, requestId: request.id });
    return reply.header('cache-control', 'no-store').send(report);
  });

  // TRD 8.2: support looks people up, masked; operators also see requests and operations; only an owner reveals.
  const staff = guard({ roles: ['owner', 'operator', 'support'] });
  const operators = guard({ roles: ['owner', 'operator'] });
  const noStore = (reply: FastifyReply) => reply.header('cache-control', 'no-store');

  app.get('/v1/admin/users', { preHandler: staff }, async (request, reply) => {
    const { email } = AdminUserLookupParams.parse(request.query);
    return noStore(reply).send(await support.lookUp(ctxOf(request), meta(request), email));
  });

  app.get('/v1/admin/users/:id', { preHandler: staff }, async (request, reply) => {
    const { id } = AdminUserParams.parse(request.params);
    return noStore(reply).send(await support.user(ctxOf(request), meta(request), id));
  });

  app.post('/v1/admin/users/:id/reveal', { preHandler: owner }, async (request, reply) => {
    const { id } = AdminUserParams.parse(request.params);
    const { reason } = AdminRevealBody.parse(request.body);
    return noStore(reply).send(await support.reveal(ctxOf(request), meta(request), id, reason));
  });

  app.get('/v1/admin/requests', { preHandler: operators }, async (request, reply) => {
    const q = AdminRequestsParams.parse(request.query);
    return noStore(reply).send(await support.requests(ctxOf(request), meta(request), q));
  });

  app.get('/v1/admin/overview', { preHandler: operators }, async (request, reply) => noStore(reply).send(await support.overview(ctxOf(request), meta(request))));

  app.get('/v1/admin/operations', { preHandler: operators }, async (request, reply) => noStore(reply).send(await support.operations(ctxOf(request), meta(request))));

  app.get('/v1/admin/contacts/demand', { preHandler: operators }, async (request, reply) => noStore(reply).send(await contacts.demandView(ctxOf(request), meta(request))));

  app.get('/v1/admin/contacts/found', { preHandler: operators }, async (request, reply) => noStore(reply).send(await contacts.foundView(ctxOf(request), meta(request))));

  app.get('/v1/admin/admins', { preHandler: owner }, async (request) => ({ admins: await users.list(ctxOf(request), meta(request)) }));

  app.post('/v1/admin/admins', { preHandler: owner }, async (request, reply) => {
    const body = AddAdminBody.parse(request.body);
    return reply.status(201).send({ admin: await users.add(ctxOf(request), meta(request), body) });
  });

  app.patch('/v1/admin/admins/:id', { preHandler: owner }, async (request) => {
    const { id } = AdminParams.parse(request.params);
    const body = UpdateAdminBody.parse(request.body);
    return { admin: await users.update(ctxOf(request), meta(request), id, body) };
  });
};

/** Where the browser lands after Google: the admin app's sign-in page, with a step or a reason code. */
function adminRedirect(origin: string, outcome: AdminCallbackOutcome): string {
  const url = new URL('/sign-in', origin);
  if (outcome.kind === 'pending') url.searchParams.set('step', outcome.enrolled ? 'verify' : 'enroll');
  else url.searchParams.set('auth_error', outcome.reason);
  return url.toString();
}
