import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError, Problems } from '../../common/errors.js';
import type { TokenVault } from '../../crypto/token-vault.js';
import type { AuditRepository } from '../audit/audit.repository.js';
import { GoogleOAuthError, type CodeExchangeResult, type GoogleOAuthClient } from '../auth/google-oauth.js';
import { sha256Hex } from '../auth/session.service.js';
import type { AdminRepository, AdminUser } from './admin.repository.js';
import { matchTotp, newTotpSecret, otpauthUri } from './totp.js';

/** TRD 8.1: admin sessions last 8 hours, counted from passing the second factor, and are never extended. */
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
/** Between Google and the code from the authenticator app. */
export const ADMIN_PENDING_TTL_MS = 10 * 60 * 1000;
const STATE_TTL_MS = 10 * 60 * 1000;
/** Wrong codes allowed on one sign-in before the session is ended and the person has to start again. */
export const MAX_TOTP_FAILURES = 5;

export type AdminFlowFailure = 'access_denied' | 'invalid_state' | 'exchange_failed' | 'not_allowed';

export type AdminCallbackOutcome =
  | { kind: 'pending'; sessionToken: string; maxAgeSec: number; enrolled: boolean }
  | { kind: 'failed'; reason: AdminFlowFailure };

export interface AdminContext {
  sessionId: string;
  stage: 'pending_2fa' | 'active';
  admin: AdminUser;
  expiresAt: Date;
  /** Derived from the admin cookie, with a different label from the user CSRF token. */
  csrfToken: string;
}

/** Who is acting and from where, for the audit log. */
export interface AdminCallMeta {
  ip: string;
  requestId: string;
}

export const adminCsrfFor = (token: string): string => createHash('sha256').update(`erase-admin-csrf:${token}`).digest('base64url');

const sameSecret = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

const totpContext = (adminId: string): string => `admin_totp:${adminId}`;

export const AdminProblems = {
  notConfigured: () => Problems.unavailable('admin_not_configured', 'Admin sign-in is not configured', 'Admin sign-in is switched off in this environment.'),
  ipNotAllowed: () => new AppError(403, 'ip_not_allowed', 'Not allowed from this network', 'The admin app can only be used from an allowed network.'),
  secondFactorRequired: () =>
    new AppError(403, 'second_factor_required', 'Enter your code first', 'Enter the code from your authenticator app to finish signing in.'),
  totpInvalid: () => new AppError(422, 'totp_invalid', 'That code did not work', 'Check the code in your authenticator app and try again.'),
  totpLocked: () => new AppError(401, 'totp_locked', 'Too many wrong codes', 'Sign in with Google again to get a new try.'),
  totpAlreadyEnrolled: () =>
    Problems.conflict('totp_already_enrolled', 'Authenticator already set up', 'Enter the code from the authenticator app you set up before.'),
  totpNotEnrolled: () => Problems.conflict('totp_not_enrolled', 'Authenticator not set up', 'Set up your authenticator app first.'),
  encryptionNotConfigured: () =>
    Problems.unavailable('encryption_not_configured', 'Token encryption is not configured', 'The second factor cannot be stored in this environment.'),
};

export interface AdminAuthServiceDeps {
  repo: AdminRepository;
  audit: AuditRepository;
  /** A Google client whose redirect URI is the admin callback. Undefined when admin sign-in is off. */
  google: GoogleOAuthClient | undefined;
  vault: TokenVault | undefined;
  now?: () => Date;
}

/** Admin sign-in (roadmap 3.1, TRD 8.1): Google identifies the person, a TOTP code is the second factor. */
export class AdminAuthService {
  private readonly now: () => Date;

  constructor(private readonly deps: AdminAuthServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  get configured(): boolean {
    return this.deps.google !== undefined;
  }

  private google(): GoogleOAuthClient {
    if (!this.deps.google) throw AdminProblems.notConfigured();
    return this.deps.google;
  }

  private vault(): TokenVault {
    if (!this.deps.vault) throw AdminProblems.encryptionNotConfigured();
    return this.deps.vault;
  }

  private async audit(admin: AdminUser | undefined, action: string, meta: AdminCallMeta, extra: { targetType?: string; targetId?: string } = {}): Promise<void> {
    await this.deps.audit.record({
      actorType: 'admin',
      ...(admin ? { actorId: admin.id, role: admin.role } : {}),
      action,
      ...extra,
      ip: meta.ip,
      requestId: meta.requestId,
    });
  }

  async begin(): Promise<{ url: string; state: string }> {
    const google = this.google();
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(16).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    await this.deps.repo.createOauthState({
      stateHash: sha256Hex(state),
      codeVerifier,
      nonce,
      expiresAt: new Date(this.now().getTime() + STATE_TTL_MS),
    });
    const url = google.authorizationUrl({ purpose: 'signin', state, nonce, codeChallenge: createHash('sha256').update(codeVerifier).digest('base64url') });
    return { url, state };
  }

  /**
   * Google has identified the person. Only an address an owner added, on an active admin, gets in, and after the
   * first sign-in only with the same Google account. The session it starts can do nothing but the second factor.
   */
  async complete(input: {
    code: string | undefined;
    state: string | undefined;
    error: string | undefined;
    cookieState: string | undefined;
    meta: AdminCallMeta;
  }): Promise<AdminCallbackOutcome> {
    const { state, cookieState } = input;
    if (!state || !cookieState || !sameSecret(state, cookieState)) return { kind: 'failed', reason: 'invalid_state' };
    const stored = await this.deps.repo.consumeOauthState(sha256Hex(state), this.now());
    if (!stored) return { kind: 'failed', reason: 'invalid_state' };
    if (input.error) return { kind: 'failed', reason: 'access_denied' };
    if (!input.code) return { kind: 'failed', reason: 'invalid_state' };

    let result: CodeExchangeResult;
    try {
      result = await this.google().exchangeCode(input.code, stored.codeVerifier, stored.nonce);
    } catch (err) {
      if (err instanceof GoogleOAuthError) return { kind: 'failed', reason: 'exchange_failed' };
      throw err;
    }

    const now = this.now();
    const admin = await this.deps.repo.findByEmail(result.identity.email);
    // A refused sign-in is audited without the address that tried: it may not be staff at all.
    if (!admin || admin.status !== 'active') {
      await this.audit(undefined, 'admin.sign_in_refused', input.meta);
      return { kind: 'failed', reason: 'not_allowed' };
    }
    if (admin.googleSub === null) {
      if (!(await this.deps.repo.bindGoogle(admin.id, result.identity.sub, result.identity.name, now))) {
        await this.audit(undefined, 'admin.sign_in_refused', input.meta, { targetType: 'admin_user', targetId: admin.id });
        return { kind: 'failed', reason: 'not_allowed' };
      }
    } else if (admin.googleSub !== result.identity.sub) {
      await this.audit(undefined, 'admin.sign_in_refused', input.meta, { targetType: 'admin_user', targetId: admin.id });
      return { kind: 'failed', reason: 'not_allowed' };
    }

    const token = randomBytes(32).toString('base64url');
    await this.deps.repo.createSession({ adminId: admin.id, tokenHash: sha256Hex(token), expiresAt: new Date(now.getTime() + ADMIN_PENDING_TTL_MS), now });
    await this.audit(admin, 'admin.sign_in.google', input.meta, { targetType: 'admin_user', targetId: admin.id });
    return { kind: 'pending', sessionToken: token, maxAgeSec: ADMIN_PENDING_TTL_MS / 1000, enrolled: admin.totpConfirmedAt !== null };
  }

  async authenticate(token: string | undefined): Promise<AdminContext | undefined> {
    if (!token || token.length > 128) return undefined;
    const s = await this.deps.repo.findSession(sha256Hex(token), this.now());
    if (!s) return undefined;
    return { sessionId: s.id, stage: s.stage, admin: s.admin, expiresAt: s.expiresAt, csrfToken: adminCsrfFor(token) };
  }

  /** A new secret for the authenticator app. Allowed only until a code from it has been accepted once. */
  async enroll(ctx: AdminContext, meta: AdminCallMeta): Promise<{ secret: string; otpauthUri: string }> {
    if (ctx.admin.totpConfirmedAt) throw AdminProblems.totpAlreadyEnrolled();
    const secret = newTotpSecret();
    const sealed = await this.vault().seal(secret, totpContext(ctx.admin.id));
    if (!(await this.deps.repo.setPendingTotp(ctx.admin.id, sealed, this.now()))) throw AdminProblems.totpAlreadyEnrolled();
    await this.audit(ctx.admin, 'admin.totp.enroll_started', meta, { targetType: 'admin_user', targetId: ctx.admin.id });
    return { secret, otpauthUri: otpauthUri(secret, ctx.admin.email) };
  }

  /**
   * Checks the code. A right one confirms the authenticator (the first time), activates the session under a new
   * token and returns it. A wrong one is counted; the fifth ends the session.
   */
  async verify(ctx: AdminContext, code: string, meta: AdminCallMeta): Promise<{ sessionToken: string; maxAgeSec: number; expiresAt: Date }> {
    const admin = ctx.admin;
    if (!admin.totp) throw AdminProblems.totpNotEnrolled();
    const secret = await this.vault().open(admin.totp, totpContext(admin.id));
    const now = this.now();
    const step = matchTotp(secret, code, now.getTime(), admin.totpLastStep);
    if (step === undefined || !(await this.deps.repo.useTotpStep(admin.id, step, now))) {
      const failures = await this.deps.repo.addFailedTotp(ctx.sessionId);
      if (failures >= MAX_TOTP_FAILURES) {
        await this.deps.repo.revokeSession(ctx.sessionId, now);
        await this.audit(admin, 'admin.totp.locked', meta, { targetType: 'admin_user', targetId: admin.id });
        throw AdminProblems.totpLocked();
      }
      await this.audit(admin, 'admin.totp.failed', meta, { targetType: 'admin_user', targetId: admin.id });
      throw AdminProblems.totpInvalid();
    }
    if (!admin.totpConfirmedAt) await this.audit(admin, 'admin.totp.enrolled', meta, { targetType: 'admin_user', targetId: admin.id });

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_MS);
    if (!(await this.deps.repo.activateSession(ctx.sessionId, sha256Hex(token), expiresAt, now))) throw Problems.unauthorized();
    await this.audit(admin, 'admin.sign_in', meta, { targetType: 'admin_user', targetId: admin.id });
    return { sessionToken: token, maxAgeSec: ADMIN_SESSION_TTL_MS / 1000, expiresAt };
  }

  async logout(ctx: AdminContext, meta: AdminCallMeta): Promise<void> {
    await this.deps.repo.revokeSession(ctx.sessionId, this.now());
    await this.audit(ctx.admin, 'admin.sign_out', meta, { targetType: 'admin_user', targetId: ctx.admin.id });
  }
}
