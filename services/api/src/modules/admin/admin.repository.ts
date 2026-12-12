import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import { adminOauthStates, adminSessions, adminUsers, type ADMIN_ROLES, type ADMIN_STATUSES } from '../../db/schema/index.js';

export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AdminStatus = (typeof ADMIN_STATUSES)[number];

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  googleSub: string | null;
  role: AdminRole;
  status: AdminStatus;
  totp: { ciphertext: string; keyId: string } | null;
  totpConfirmedAt: Date | null;
  totpLastStep: number | null;
  lastSignInAt: Date | null;
  createdAt: Date;
}

export interface AdminSessionRecord {
  id: string;
  stage: 'pending_2fa' | 'active';
  failedTotpAttempts: number;
  expiresAt: Date;
  admin: AdminUser;
}

const userColumns = {
  id: adminUsers.id,
  email: adminUsers.email,
  name: adminUsers.name,
  googleSub: adminUsers.googleSub,
  role: adminUsers.role,
  status: adminUsers.status,
  totpCiphertext: adminUsers.totpCiphertext,
  totpKeyId: adminUsers.totpKeyId,
  totpConfirmedAt: adminUsers.totpConfirmedAt,
  totpLastStep: adminUsers.totpLastStep,
  lastSignInAt: adminUsers.lastSignInAt,
  createdAt: adminUsers.createdAt,
};

type UserRow = { [K in keyof typeof userColumns]: (typeof userColumns)[K]['_']['data'] | null } & { id: string; email: string; role: AdminRole; status: AdminStatus; createdAt: Date };

const toUser = (r: UserRow): AdminUser => ({
  id: r.id,
  email: r.email,
  name: r.name,
  googleSub: r.googleSub,
  role: r.role,
  status: r.status,
  totp: r.totpCiphertext && r.totpKeyId ? { ciphertext: r.totpCiphertext, keyId: r.totpKeyId } : null,
  totpConfirmedAt: r.totpConfirmedAt,
  totpLastStep: r.totpLastStep,
  lastSignInAt: r.lastSignInAt,
  createdAt: r.createdAt,
});

/** The only code that touches the admin tables. */
export function createAdminRepository(db: Db) {
  return {
    async createOauthState(row: { stateHash: string; codeVerifier: string; nonce: string; expiresAt: Date }): Promise<void> {
      await db.insert(adminOauthStates).values({ id: newId('adminOauthState'), ...row });
    },

    /** Single use: the first caller gets the row; a replay or an expired state gets undefined. */
    async consumeOauthState(stateHash: string, now: Date): Promise<{ codeVerifier: string; nonce: string } | undefined> {
      const [row] = await db
        .update(adminOauthStates)
        .set({ consumedAt: now })
        .where(and(eq(adminOauthStates.stateHash, stateHash), isNull(adminOauthStates.consumedAt), gt(adminOauthStates.expiresAt, now)))
        .returning({ codeVerifier: adminOauthStates.codeVerifier, nonce: adminOauthStates.nonce });
      return row;
    },

    async findByEmail(email: string): Promise<AdminUser | undefined> {
      const [row] = await db.select(userColumns).from(adminUsers).where(eq(adminUsers.email, email.toLowerCase()));
      return row ? toUser(row as UserRow) : undefined;
    },

    async findById(id: string): Promise<AdminUser | undefined> {
      const [row] = await db.select(userColumns).from(adminUsers).where(eq(adminUsers.id, id));
      return row ? toUser(row as UserRow) : undefined;
    },

    async list(): Promise<AdminUser[]> {
      const rows = await db.select(userColumns).from(adminUsers).orderBy(asc(adminUsers.email));
      return rows.map((r) => toUser(r as UserRow));
    },

    /** Undefined when the address is already listed. */
    async create(row: { email: string; role: AdminRole; now: Date }): Promise<AdminUser | undefined> {
      const [created] = await db
        .insert(adminUsers)
        .values({ id: newId('adminUser'), email: row.email.toLowerCase(), role: row.role, createdAt: row.now, updatedAt: row.now })
        .onConflictDoNothing()
        .returning(userColumns);
      return created ? toUser(created as UserRow) : undefined;
    },

    /** Ties the Google account to the admin at the first sign-in. False when another admin already has that account. */
    async bindGoogle(id: string, googleSub: string, name: string, now: Date): Promise<boolean> {
      const rows = await db
        .update(adminUsers)
        .set({ googleSub, name, updatedAt: now })
        .where(and(eq(adminUsers.id, id), isNull(adminUsers.googleSub)))
        .returning({ id: adminUsers.id })
        .catch((err: unknown) => {
          if ((err as { code?: string }).code === '23505') return [];
          throw err;
        });
      return rows.length === 1;
    },

    async update(id: string, patch: { role?: AdminRole; status?: AdminStatus }, now: Date): Promise<AdminUser | undefined> {
      const [row] = await db
        .update(adminUsers)
        .set({ ...patch, updatedAt: now })
        .where(eq(adminUsers.id, id))
        .returning(userColumns);
      return row ? toUser(row as UserRow) : undefined;
    },

    /** Stores a new, unconfirmed secret. Refused (false) once a secret is confirmed. */
    async setPendingTotp(id: string, sealed: { ciphertext: string; keyId: string }, now: Date): Promise<boolean> {
      const rows = await db
        .update(adminUsers)
        .set({ totpCiphertext: sealed.ciphertext, totpKeyId: sealed.keyId, totpLastStep: null, updatedAt: now })
        .where(and(eq(adminUsers.id, id), isNull(adminUsers.totpConfirmedAt)))
        .returning({ id: adminUsers.id });
      return rows.length === 1;
    },

    /**
     * Records a used step, and confirms the secret if it was not yet. The step must be newer than the last one used:
     * the condition is checked in the same statement, so two requests with the same code cannot both pass.
     */
    async useTotpStep(id: string, step: number, now: Date): Promise<boolean> {
      const rows = await db
        .update(adminUsers)
        .set({
          totpLastStep: step,
          totpConfirmedAt: sql`coalesce(${adminUsers.totpConfirmedAt}, ${now})`,
          lastSignInAt: now,
          updatedAt: now,
        })
        .where(and(eq(adminUsers.id, id), sql`(${adminUsers.totpLastStep} IS NULL OR ${adminUsers.totpLastStep} < ${step})`))
        .returning({ id: adminUsers.id });
      return rows.length === 1;
    },

    /** For a lost phone: the admin enrols again at their next sign-in. */
    async clearTotp(id: string, now: Date): Promise<void> {
      await db
        .update(adminUsers)
        .set({ totpCiphertext: null, totpKeyId: null, totpConfirmedAt: null, totpLastStep: null, updatedAt: now })
        .where(eq(adminUsers.id, id));
    },

    async createSession(row: { adminId: string; tokenHash: string; expiresAt: Date; now: Date }): Promise<string> {
      const id = newId('adminSession');
      await db.insert(adminSessions).values({ id, adminId: row.adminId, tokenHash: row.tokenHash, expiresAt: row.expiresAt, createdAt: row.now });
      return id;
    },

    /** A live session (not revoked, not expired) of an active admin. */
    async findSession(tokenHash: string, now: Date): Promise<AdminSessionRecord | undefined> {
      const [row] = await db
        .select({
          ...userColumns,
          sessionId: adminSessions.id,
          stage: adminSessions.stage,
          failedTotpAttempts: adminSessions.failedTotpAttempts,
          expiresAt: adminSessions.expiresAt,
        })
        .from(adminSessions)
        .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminId))
        .where(
          and(
            eq(adminSessions.tokenHash, tokenHash),
            isNull(adminSessions.revokedAt),
            gt(adminSessions.expiresAt, now),
            eq(adminUsers.status, 'active'),
          ),
        );
      if (!row) return undefined;
      return {
        id: row.sessionId,
        stage: row.stage,
        failedTotpAttempts: row.failedTotpAttempts,
        expiresAt: row.expiresAt,
        admin: toUser(row as UserRow),
      };
    },

    /** Moves a pending session to active under a new token. False if it was no longer pending. */
    async activateSession(id: string, tokenHash: string, expiresAt: Date, now: Date): Promise<boolean> {
      const rows = await db
        .update(adminSessions)
        .set({ stage: 'active', tokenHash, expiresAt, activatedAt: now })
        .where(and(eq(adminSessions.id, id), eq(adminSessions.stage, 'pending_2fa'), isNull(adminSessions.revokedAt)))
        .returning({ id: adminSessions.id });
      return rows.length === 1;
    },

    /** Counts a wrong code and returns the new count. */
    async addFailedTotp(id: string): Promise<number> {
      const [row] = await db
        .update(adminSessions)
        .set({ failedTotpAttempts: sql`${adminSessions.failedTotpAttempts} + 1` })
        .where(eq(adminSessions.id, id))
        .returning({ n: adminSessions.failedTotpAttempts });
      return row?.n ?? 0;
    },

    async revokeSession(id: string, now: Date): Promise<void> {
      await db.update(adminSessions).set({ revokedAt: now }).where(and(eq(adminSessions.id, id), isNull(adminSessions.revokedAt)));
    },

    async revokeAllSessions(adminId: string, now: Date): Promise<void> {
      await db.update(adminSessions).set({ revokedAt: now }).where(and(eq(adminSessions.adminId, adminId), isNull(adminSessions.revokedAt)));
    },
  };
}
export type AdminRepository = ReturnType<typeof createAdminRepository>;
