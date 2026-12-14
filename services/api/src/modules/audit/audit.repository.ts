import { and, desc, eq, gte, lt, type SQL } from 'drizzle-orm';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import { auditLog } from '../../db/schema/index.js';

export interface AuditEntry {
  actorType: 'user' | 'system' | 'admin';
  actorId?: string;
  /** The admin's role at the time of the action. Admin entries only. */
  role?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  /** Why an admin did something, in their words (a reveal, a change). Never personal content. */
  reason?: string;
  /** The admin's address. Admin entries only (TRD 8.1); users' addresses are never recorded. */
  ip?: string;
  requestId?: string;
}

export interface AuditRow {
  id: string;
  at: Date;
  actorType: 'user' | 'system' | 'admin';
  actorId: string | null;
  role: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  reason: string | null;
  ip: string | null;
  requestId: string | null;
}

export interface AuditQuery {
  limit: number;
  /** An entry id: only entries older than it (ids are ULIDs, so they sort by time). */
  before?: string;
  actorType?: 'user' | 'system' | 'admin';
  actorId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  /** Only entries at or after this time. */
  from?: Date;
  /** Only entries before this time. */
  to?: Date;
}

/** Append-only. Holds ids and action names, never personal content. */
export function createAuditRepository(db: Db) {
  return {
    async record(e: AuditEntry): Promise<void> {
      await db.insert(auditLog).values({
        id: newId('audit'),
        actorType: e.actorType,
        actorId: e.actorId ?? null,
        role: e.role ?? null,
        action: e.action,
        targetType: e.targetType ?? null,
        targetId: e.targetId ?? null,
        reason: e.reason ?? null,
        ip: e.ip ?? null,
        requestId: e.requestId ?? null,
      });
    },

    /** Newest first. */
    async list(q: AuditQuery): Promise<AuditRow[]> {
      const where: SQL[] = [];
      if (q.before) where.push(lt(auditLog.id, q.before));
      if (q.actorType) where.push(eq(auditLog.actorType, q.actorType));
      if (q.actorId) where.push(eq(auditLog.actorId, q.actorId));
      if (q.action) where.push(eq(auditLog.action, q.action));
      if (q.targetType) where.push(eq(auditLog.targetType, q.targetType));
      if (q.targetId) where.push(eq(auditLog.targetId, q.targetId));
      if (q.from) where.push(gte(auditLog.at, q.from));
      if (q.to) where.push(lt(auditLog.at, q.to));
      const rows = await db
        .select()
        .from(auditLog)
        .where(where.length ? and(...where) : undefined)
        .orderBy(desc(auditLog.id))
        .limit(q.limit);
      return rows;
    },
  };
}
export type AuditRepository = ReturnType<typeof createAuditRepository>;
