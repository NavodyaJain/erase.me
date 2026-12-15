import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import { adminReveals, type REQUEST_STATUSES } from '../../db/schema/index.js';

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface SupportUser {
  id: string;
  email: string;
  status: 'active' | 'suspended' | 'deleting';
  createdAt: Date;
  deletionDueAt: Date | null;
  inboxes: Array<{ id: string; email: string; status: string; connectedAt: Date; lastScanAt: Date | null }>;
  companies: Record<string, number>;
  requests: Record<string, number>;
}

export interface SupportRequestRow {
  id: string;
  userId: string;
  company: string;
  channel: string;
  status: RequestStatus;
  createdAt: Date;
  sentAt: Date | null;
  dueAt: Date | null;
  followupsSent: number;
}

const counts = (rows: Array<{ k: string; n: number }>): Record<string, number> => Object.fromEntries(rows.map((r) => [r.k, Number(r.n)]));
const toDate = (v: unknown): Date | null => (v === null || v === undefined ? null : new Date(v as string));

/**
 * Reads for the admin Users, Requests, Overview and Operations screens (ROADMAP 3.2, 3.5). Every read here is audited by
 * the service before it is returned. Nothing here writes to a person's data or sends anything: the only write is a
 * reveal record.
 */
export function createAdminSupportRepository(db: Db) {
  return {
    /** People whose sign-in address or a connected inbox is exactly this address (case ignored). Deleted people are left out. */
    async findUserIdsByEmail(email: string): Promise<string[]> {
      const result = await db.execute<{ id: string }>(sql`
        SELECT u.id FROM users u
         WHERE u.deleted_at IS NULL
           AND (lower(u.email) = lower(${email}) OR EXISTS (SELECT 1 FROM inboxes i WHERE i.user_id = u.id AND lower(i.email) = lower(${email})))
         ORDER BY u.created_at, u.id
         LIMIT 10`);
      return result.rows.map((r) => r.id);
    },

    async user(id: string): Promise<SupportUser | undefined> {
      const u = await db.execute<{ id: string; email: string; status: SupportUser['status']; created_at: Date; deletion_due_at: Date | null }>(sql`
        SELECT id, email, status, created_at, deletion_due_at FROM users WHERE id = ${id} AND deleted_at IS NULL`);
      const row = u.rows[0];
      if (!row) return undefined;
      const [inboxes, companies, requests] = await Promise.all([
        db.execute<{ id: string; email: string; status: string; connected_at: Date; last_scan_at: Date | null }>(sql`
          SELECT id, email, status, connected_at, last_scan_at FROM inboxes WHERE user_id = ${id} ORDER BY connected_at, id`),
        db.execute<{ k: string; n: number }>(sql`SELECT status::text AS k, count(*)::int AS n FROM user_companies WHERE user_id = ${id} GROUP BY 1`),
        db.execute<{ k: string; n: number }>(sql`SELECT status::text AS k, count(*)::int AS n FROM requests WHERE user_id = ${id} GROUP BY 1`),
      ]);
      return {
        id: row.id,
        email: row.email,
        status: row.status,
        createdAt: new Date(row.created_at),
        deletionDueAt: toDate(row.deletion_due_at),
        inboxes: inboxes.rows.map((i) => ({ id: i.id, email: i.email, status: i.status, connectedAt: new Date(i.connected_at), lastScanAt: toDate(i.last_scan_at) })),
        companies: counts(companies.rows),
        requests: counts(requests.rows),
      };
    },

    /** The reveal this staff member holds for this person right now, if any. */
    async activeReveal(adminId: string, userId: string, now: Date): Promise<{ expiresAt: Date } | undefined> {
      const [row] = await db
        .select({ expiresAt: adminReveals.expiresAt })
        .from(adminReveals)
        .where(and(eq(adminReveals.adminId, adminId), eq(adminReveals.userId, userId), gt(adminReveals.expiresAt, now)))
        .orderBy(desc(adminReveals.expiresAt))
        .limit(1);
      return row;
    },

    async addReveal(adminId: string, userId: string, reason: string, at: Date, expiresAt: Date): Promise<void> {
      await db.insert(adminReveals).values({ id: newId('adminReveal'), adminId, userId, reason, createdAt: at, expiresAt });
    },

    /** Requests newest first, with the company's name and no address, text or reply. */
    async requests(opts: { status?: RequestStatus; before?: Date; limit: number }): Promise<SupportRequestRow[]> {
      const result = await db.execute<{
        id: string;
        user_id: string;
        company: string;
        channel: string;
        status: RequestStatus;
        created_at: Date;
        sent_at: Date | null;
        due_at: Date | null;
        followups_sent: number;
      }>(sql`
        SELECT r.id, r.user_id, c.name AS company, r.channel::text AS channel, r.status, r.created_at, r.sent_at, r.due_at,
               (SELECT count(*)::int FROM request_followups f WHERE f.request_id = r.id AND f.status IN ('sent', 'submitted')) AS followups_sent
          FROM requests r
          JOIN user_companies uc ON uc.id = r.user_company_id
          JOIN companies c ON c.id = uc.company_id
         WHERE ${opts.status ? sql`r.status = ${opts.status}` : sql`true`}
           AND ${opts.before ? sql`r.created_at < ${opts.before.toISOString()}` : sql`true`}
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT ${opts.limit}`);
      return result.rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        company: r.company,
        channel: r.channel,
        status: r.status,
        createdAt: new Date(r.created_at),
        sentAt: toDate(r.sent_at),
        dueAt: toDate(r.due_at),
        followupsSent: Number(r.followups_sent),
      }));
    },

    /** Counts only, for the Overview screen. */
    async overview(now: Date): Promise<{
      people: { total: number; active: number; deleting: number; withInbox: number };
      requests: Record<string, number>;
      attention: { pastDueNoReply: number; replyNeedsOutcome: number; approvedNotSent: number; bounced: number; inboxErrors: number; failedScans: number };
    }> {
      const iso = now.toISOString();
      const [people, requests, attention] = await Promise.all([
        db.execute<{ total: number; active: number; deleting: number; with_inbox: number }>(sql`
          SELECT count(*)::int AS total,
                 count(*) FILTER (WHERE status = 'active')::int AS active,
                 count(*) FILTER (WHERE status = 'deleting')::int AS deleting,
                 count(*) FILTER (WHERE EXISTS (SELECT 1 FROM inboxes i WHERE i.user_id = users.id AND i.status = 'connected'))::int AS with_inbox
            FROM users WHERE deleted_at IS NULL`),
        db.execute<{ k: string; n: number }>(sql`SELECT status::text AS k, count(*)::int AS n FROM requests GROUP BY 1`),
        db.execute<{ past_due: number; needs_outcome: number; approved_not_sent: number; bounced: number; inbox_errors: number; failed_scans: number }>(sql`
          SELECT (SELECT count(*)::int FROM requests WHERE status = 'sent' AND due_at < ${iso}) AS past_due,
                 (SELECT count(*)::int FROM requests WHERE status = 'reply_received') AS needs_outcome,
                 (SELECT count(*)::int FROM requests WHERE status = 'approved' AND updated_at < ${iso}::timestamptz - interval '1 day') AS approved_not_sent,
                 (SELECT count(*)::int FROM requests WHERE status = 'bounced') AS bounced,
                 (SELECT count(*)::int FROM inboxes WHERE status = 'error') AS inbox_errors,
                 (SELECT count(*)::int FROM scans WHERE status = 'failed' AND created_at > ${iso}::timestamptz - interval '7 days') AS failed_scans`),
      ]);
      const p = people.rows[0];
      const a = attention.rows[0];
      return {
        people: { total: Number(p?.total ?? 0), active: Number(p?.active ?? 0), deleting: Number(p?.deleting ?? 0), withInbox: Number(p?.with_inbox ?? 0) },
        requests: counts(requests.rows),
        attention: {
          pastDueNoReply: Number(a?.past_due ?? 0),
          replyNeedsOutcome: Number(a?.needs_outcome ?? 0),
          approvedNotSent: Number(a?.approved_not_sent ?? 0),
          bounced: Number(a?.bounced ?? 0),
          inboxErrors: Number(a?.inbox_errors ?? 0),
          failedScans: Number(a?.failed_scans ?? 0),
        },
      };
    },

    /** Counts and times only, for the Operations screen. */
    async operations(now: Date): Promise<{
      scans: Record<string, number>;
      inboxes: Record<string, number>;
      jobs: Array<{ task: string; lastRunAt: Date; dryRun: boolean; counts: Record<string, number> }>;
      registryRefreshedAt: Date | null;
    }> {
      const iso = now.toISOString();
      const [scans, inboxes, jobs, registry] = await Promise.all([
        db.execute<{ k: string; n: number }>(sql`SELECT status::text AS k, count(*)::int AS n FROM scans WHERE created_at > ${iso}::timestamptz - interval '7 days' GROUP BY 1`),
        db.execute<{ k: string; n: number }>(sql`SELECT status::text AS k, count(*)::int AS n FROM inboxes GROUP BY 1`),
        db.execute<{ task: string; started_at: Date; dry_run: boolean; counts: Record<string, number> }>(sql`
          SELECT DISTINCT ON (task) task, started_at, dry_run, counts FROM job_runs ORDER BY task, started_at DESC`),
        db.execute<{ at: Date | null }>(sql`SELECT max(refreshed_at) AS at FROM registry_stats`),
      ]);
      return {
        scans: counts(scans.rows),
        inboxes: counts(inboxes.rows),
        jobs: jobs.rows.map((j) => ({ task: j.task, lastRunAt: new Date(j.started_at), dryRun: j.dry_run, counts: j.counts })),
        registryRefreshedAt: toDate(registry.rows[0]?.at),
      };
    },
  };
}

export type AdminSupportRepository = ReturnType<typeof createAdminSupportRepository>;
