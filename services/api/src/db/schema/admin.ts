import { sql } from 'drizzle-orm';
import { bigint, check, index, integer, pgEnum, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { createdAt, idCheck, ts, updatedAt } from './_shared.js';

/** TRD 8.2. Owner: everything. Operator: requests, companies, users masked. Support: tickets and masked user lookup. */
export const ADMIN_ROLES = ['owner', 'operator', 'support'] as const;
export const adminRole = pgEnum('admin_role', ADMIN_ROLES);

export const ADMIN_STATUSES = ['active', 'disabled'] as const;
export const adminStatus = pgEnum('admin_status', ADMIN_STATUSES);

/** A session starts at `pending_2fa` after Google sign-in and becomes `active` only after a correct TOTP code. */
export const ADMIN_SESSION_STAGES = ['pending_2fa', 'active'] as const;
export const adminSessionStage = pgEnum('admin_session_stage', ADMIN_SESSION_STAGES);

/**
 * Staff who may use the admin app (PRD F11, TRD 8.1). Separate from `users`: a staff member's own Erase.me account,
 * if they have one, is a different row in a different table with a different cookie. An owner adds a person by email;
 * their Google account is bound (`google_sub`) at the first sign-in and must match after that.
 * The TOTP secret is sealed with the token vault, like Gmail refresh tokens. `totp_last_step` stops a code being reused.
 */
export const adminUsers = pgTable(
  'admin_users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    name: text('name'),
    googleSub: text('google_sub'),
    role: adminRole('role').notNull(),
    status: adminStatus('status').notNull().default('active'),
    totpCiphertext: text('totp_ciphertext'),
    totpKeyId: text('totp_key_id'),
    totpConfirmedAt: ts('totp_confirmed_at'),
    totpLastStep: bigint('totp_last_step', { mode: 'number' }),
    lastSignInAt: ts('last_sign_in_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('admin_users_email_key').on(t.email),
    uniqueIndex('admin_users_google_sub_key').on(t.googleSub),
    idCheck(t, 'admin_users', 'adm'),
    check('admin_users_email_lower', sql`${t.email} = lower(${t.email})`),
    check('admin_users_totp_sealed', sql`(${t.totpCiphertext} IS NULL) = (${t.totpKeyId} IS NULL)`),
    check('admin_users_totp_confirmed_has_secret', sql`${t.totpConfirmedAt} IS NULL OR ${t.totpCiphertext} IS NOT NULL`),
  ],
);

/**
 * Admin sessions. Like user sessions only the SHA-256 of the cookie token is stored. Absolute expiry (8 hours from
 * sign-in, never extended); a `pending_2fa` session lasts 10 minutes. A new token is issued when the second factor
 * is passed, so the token that was handed out before it is worthless.
 */
export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id')
      .notNull()
      .references(() => adminUsers.id),
    tokenHash: text('token_hash').notNull(),
    stage: adminSessionStage('stage').notNull().default('pending_2fa'),
    failedTotpAttempts: integer('failed_totp_attempts').notNull().default(0),
    createdAt: createdAt(),
    expiresAt: ts('expires_at').notNull(),
    activatedAt: ts('activated_at'),
    revokedAt: ts('revoked_at'),
  },
  (t) => [
    uniqueIndex('admin_sessions_token_hash_key').on(t.tokenHash),
    index('admin_sessions_admin_id_idx').on(t.adminId),
    idCheck(t, 'admin_sessions', 'ads'),
    check('admin_sessions_failed_range', sql`${t.failedTotpAttempts} >= 0`),
    check('admin_sessions_active_has_time', sql`${t.stage} <> 'active' OR ${t.activatedAt} IS NOT NULL`),
  ],
);

/** One row per admin Google sign-in attempt: state, PKCE verifier and nonce. Single use, 10 minutes. */
export const adminOauthStates = pgTable(
  'admin_oauth_states',
  {
    id: text('id').primaryKey(),
    stateHash: text('state_hash').notNull(),
    codeVerifier: text('code_verifier').notNull(),
    nonce: text('nonce').notNull(),
    createdAt: createdAt(),
    expiresAt: ts('expires_at').notNull(),
    consumedAt: ts('consumed_at'),
  },
  (t) => [uniqueIndex('admin_oauth_states_state_hash_key').on(t.stateHash), idCheck(t, 'admin_oauth_states', 'aos')],
);

/**
 * A reveal of one user's email addresses by a staff member (PRD F11: reveal needs a reason and expires after 10
 * minutes). Append-only: a reveal is never extended or edited, a new one is recorded. The reason is also in the audit
 * log entry written before the addresses are returned.
 */
export const adminReveals = pgTable(
  'admin_reveals',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id')
      .notNull()
      .references(() => adminUsers.id),
    userId: text('user_id').notNull(),
    reason: text('reason').notNull(),
    createdAt: createdAt(),
    expiresAt: ts('expires_at').notNull(),
  },
  (t) => [
    idCheck(t, 'admin_reveals', 'rvl'),
    index('admin_reveals_admin_user_idx').on(t.adminId, t.userId, t.expiresAt),
    check('admin_reveals_reason_length', sql`char_length(${t.reason}) BETWEEN 10 AND 500`),
    check('admin_reveals_expiry_order', sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);
