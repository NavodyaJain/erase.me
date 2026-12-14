import { and, eq, sql } from 'drizzle-orm';
import type { Db } from '../../db/client.js';
import { companies } from '../../db/schema/companies.js';
import { registryStats } from '../../db/schema/registry.js';
import { OUTCOME_VALUES, type OutcomeValue } from '../requests/outcomes.js';
import type { RequestFacts } from './methodology.js';

/** One sent request, as the refresh job needs it. Read in memory and only ever turned into counts. */
export interface SentRequestFacts extends RequestFacts {
  companyId: string;
  userId: string;
}

export type RegistryStatsRow = typeof registryStats.$inferInsert;
export interface RegistryStatsWithCompany extends RegistryStatsRow {
  slug: string;
  name: string;
}

const isOutcome = (v: unknown): v is OutcomeValue => typeof v === 'string' && (OUTCOME_VALUES as readonly string[]).includes(v);

export function createRegistryRepository(db: Db) {
  return {
    /** Every request first sent in [from, to), with the facts the methodology needs. Ids, times and codes only. */
    async sentRequests(from: Date, to: Date): Promise<SentRequestFacts[]> {
      const { rows } = await db.execute<{
        company_id: string;
        user_id: string;
        channel: 'email' | 'web_form';
        sent_at: Date | string;
        real_send: boolean;
        bounced: boolean;
        first_company_reply_at: Date | string | null;
        latest_outcome: string | null;
      }>(sql`
        SELECT uc.company_id, r.user_id, r.channel, r.sent_at,
               EXISTS (SELECT 1 FROM request_events e
                        WHERE e.request_id = r.id AND e.type = 'sent' AND e.payload ->> 'delivery' = 'real') AS real_send,
               (r.status = 'bounced' OR EXISTS (SELECT 1 FROM request_events e WHERE e.request_id = r.id AND e.type = 'bounced')) AS bounced,
               (SELECT min(rr.received_at) FROM request_replies rr
                 WHERE rr.request_id = r.id AND rr.sender_match = 'company' AND NOT rr.automatic) AS first_company_reply_at,
               (SELECT e.payload ->> 'outcome' FROM request_events e
                 WHERE e.request_id = r.id AND e.type IN ('outcome_set', 'reply_label') AND e.payload ? 'outcome'
                 ORDER BY e.created_at DESC, e.id DESC LIMIT 1) AS latest_outcome
          FROM requests r
          JOIN user_companies uc ON uc.id = r.user_company_id
         WHERE r.sent_at IS NOT NULL AND r.sent_at >= ${from} AND r.sent_at < ${to}`);
      return rows.map((r) => ({
        companyId: r.company_id,
        userId: r.user_id,
        channel: r.channel,
        realSend: r.real_send,
        sentAt: new Date(r.sent_at),
        bounced: r.bounced,
        firstCompanyReplyAt: r.first_company_reply_at === null ? null : new Date(r.first_company_reply_at),
        latestOutcome: isOutcome(r.latest_outcome) ? r.latest_outcome : null,
      }));
    },

    /** Companies that already have numbers under this version, so a company with no requests left is set back to zero. */
    async companiesWithStats(version: number): Promise<string[]> {
      const rows = await db.select({ id: registryStats.companyId }).from(registryStats).where(eq(registryStats.methodologyVersion, version));
      return rows.map((r) => r.id);
    },

    async upsert(rows: RegistryStatsRow[]): Promise<void> {
      if (rows.length === 0) return;
      await db
        .insert(registryStats)
        .values(rows)
        .onConflictDoUpdate({
          target: [registryStats.companyId, registryStats.methodologyVersion],
          set: {
            windowStart: sql`excluded.window_start`,
            windowEnd: sql`excluded.window_end`,
            countedRequests: sql`excluded.counted_requests`,
            distinctUsers: sql`excluded.distinct_users`,
            inProgress: sql`excluded.in_progress`,
            excludedWebForm: sql`excluded.excluded_web_form`,
            excludedBounced: sql`excluded.excluded_bounced`,
            excludedTestSend: sql`excluded.excluded_test_send`,
            noReply: sql`excluded.no_reply`,
            repliedNoAnswer: sql`excluded.replied_no_answer`,
            reportedErased: sql`excluded.reported_erased`,
            reportedRefused: sql`excluded.reported_refused`,
            reportedInfoRequested: sql`excluded.reported_info_requested`,
            reportedLegalReason: sql`excluded.reported_legal_reason`,
            medianReplyDays: sql`excluded.median_reply_days`,
            refreshedAt: sql`excluded.refreshed_at`,
          },
        });
    },

    /** Every company's numbers under a version, with its public slug and name. Fictional development companies are left out. */
    async list(version: number): Promise<RegistryStatsWithCompany[]> {
      return db
        .select({ ...COLUMNS, slug: companies.slug, name: companies.name })
        .from(registryStats)
        .innerJoin(companies, eq(companies.id, registryStats.companyId))
        .where(and(eq(registryStats.methodologyVersion, version), eq(companies.isFictional, false)));
    },

    async company(slug: string, version: number): Promise<{ slug: string; name: string; stats: RegistryStatsRow | null } | null> {
      const [c] = await db.select({ id: companies.id, slug: companies.slug, name: companies.name }).from(companies).where(and(eq(companies.slug, slug), eq(companies.isFictional, false)));
      if (!c) return null;
      const [s] = await db
        .select(COLUMNS)
        .from(registryStats)
        .where(and(eq(registryStats.companyId, c.id), eq(registryStats.methodologyVersion, version)));
      return { slug: c.slug, name: c.name, stats: s ?? null };
    },
  };
}
export type RegistryRepository = ReturnType<typeof createRegistryRepository>;

const COLUMNS = {
  companyId: registryStats.companyId,
  methodologyVersion: registryStats.methodologyVersion,
  windowStart: registryStats.windowStart,
  windowEnd: registryStats.windowEnd,
  countedRequests: registryStats.countedRequests,
  distinctUsers: registryStats.distinctUsers,
  inProgress: registryStats.inProgress,
  excludedWebForm: registryStats.excludedWebForm,
  excludedBounced: registryStats.excludedBounced,
  excludedTestSend: registryStats.excludedTestSend,
  noReply: registryStats.noReply,
  repliedNoAnswer: registryStats.repliedNoAnswer,
  reportedErased: registryStats.reportedErased,
  reportedRefused: registryStats.reportedRefused,
  reportedInfoRequested: registryStats.reportedInfoRequested,
  reportedLegalReason: registryStats.reportedLegalReason,
  medianReplyDays: registryStats.medianReplyDays,
  refreshedAt: registryStats.refreshedAt,
};
