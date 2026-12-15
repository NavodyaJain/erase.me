import { and, asc, desc, eq, gt, isNull, lt, notInArray, or, sql } from 'drizzle-orm';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import { companies, companyContacts, contactDemand, inboxes, users } from '../../db/schema/index.js';

export interface DemandCount {
  domain: string;
  holders: number;
}

export interface DemandRow {
  domain: string;
  holderCount: number;
  refreshedAt: Date;
  discoveryCheckedAt: Date | null;
}

export interface FoundContactRow {
  id: string;
  companyId: string;
  companyName: string;
  domain: string | null;
  channel: string;
  value: string;
  sourceUrl: string;
  snippet: string;
  status: string;
  foundBy: string;
  foundAt: Date;
}

/** The demand domain format, as the table's CHECK has it. */
export const DOMAIN_FORMAT = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

/** The demand queue and found contacts (ADR 0013). Domains and counts, never a person. */
export function createContactsRepository(db: Db) {
  return {
    /**
     * How many people have each company that has no verified contact: active user companies (not "not mine"), people
     * who are not deleting their data, real companies only. Grouped by the company's first domain. Counts only.
     */
    async countDemand(): Promise<DemandCount[]> {
      const result = await db.execute<{ domain: string; holders: number }>(sql`
        SELECT c.domains[1] AS domain, count(DISTINCT uc.user_id)::int AS holders
          FROM user_companies uc
          JOIN companies c ON c.id = uc.company_id
          JOIN users u ON u.id = uc.user_id
         WHERE uc.status <> 'not_mine'
           AND u.status <> 'deleting' AND u.deleted_at IS NULL
           AND NOT c.is_fictional
           AND c.grievance_status <> 'verified'
           AND cardinality(c.domains) > 0
           AND NOT EXISTS (SELECT 1 FROM company_contacts cc WHERE cc.company_id = c.id AND cc.status = 'verified')
         GROUP BY 1`);
      return result.rows.map((r) => ({ domain: r.domain, holders: Number(r.holders) }));
    },

    /** The domains of people's own addresses (sign-in and inboxes), to skip as personal-looking. */
    async ownAddressDomains(): Promise<string[]> {
      const result = await db.execute<{ domain: string }>(sql`
        SELECT DISTINCT lower(split_part(email, '@', 2)) AS domain FROM ${users} WHERE deleted_at IS NULL
        UNION
        SELECT DISTINCT lower(split_part(email, '@', 2)) AS domain FROM ${inboxes}`);
      return result.rows.map((r) => r.domain).filter(Boolean);
    },

    /** Rewrites the queue: the counts given, and 0 for every domain no longer in it. Never deletes. */
    async writeDemand(rows: DemandCount[], now: Date): Promise<void> {
      await db.transaction(async (tx) => {
        for (const r of rows) {
          await tx
            .insert(contactDemand)
            .values({ domain: r.domain, holderCount: r.holders, refreshedAt: now })
            .onConflictDoUpdate({ target: contactDemand.domain, set: { holderCount: r.holders, refreshedAt: now } });
        }
        const kept = rows.map((r) => r.domain);
        await tx
          .update(contactDemand)
          .set({ holderCount: 0, refreshedAt: now })
          .where(and(gt(contactDemand.holderCount, 0), kept.length ? notInArray(contactDemand.domain, kept) : sql`true`));
      });
    },

    async listDemand(limit: number): Promise<DemandRow[]> {
      return db.select().from(contactDemand).where(gt(contactDemand.holderCount, 0)).orderBy(desc(contactDemand.holderCount), asc(contactDemand.domain)).limit(limit);
    },

    async demandSummary(): Promise<{ domains: number; refreshedAt: Date | null; lastDiscoveryAt: Date | null }> {
      const result = await db.execute<{ domains: number; refreshed_at: Date | null; last_discovery_at: Date | null }>(sql`
        SELECT count(*) FILTER (WHERE holder_count > 0)::int AS domains, max(refreshed_at) AS refreshed_at, max(discovery_checked_at) AS last_discovery_at
          FROM ${contactDemand}`);
      const r = result.rows[0];
      return { domains: Number(r?.domains ?? 0), refreshedAt: r?.refreshed_at ? new Date(r.refreshed_at) : null, lastDiscoveryAt: r?.last_discovery_at ? new Date(r.last_discovery_at) : null };
    },

    /** Queued domains that discovery has not looked at since `before`, most wanted first, with their company. */
    async dueForDiscovery(before: Date, limit: number): Promise<Array<{ domain: string; companyId: string }>> {
      const rows = await db
        .select({ domain: contactDemand.domain, companyId: companies.id })
        .from(contactDemand)
        .innerJoin(companies, and(sql`${companies.domains}[1] = ${contactDemand.domain}`, eq(companies.isFictional, false)))
        .where(and(gt(contactDemand.holderCount, 0), or(isNull(contactDemand.discoveryCheckedAt), lt(contactDemand.discoveryCheckedAt, before))))
        .orderBy(desc(contactDemand.holderCount), asc(contactDemand.domain), asc(companies.id))
        .limit(limit * 2);
      // One company per domain (the first by id), in case two catalog entries share a first domain.
      const seen = new Set<string>();
      return rows.filter((r) => (seen.has(r.domain) ? false : (seen.add(r.domain), true))).slice(0, limit);
    },

    async markChecked(domain: string, at: Date): Promise<void> {
      await db.update(contactDemand).set({ discoveryCheckedAt: at }).where(eq(contactDemand.domain, domain));
    },

    /** Adds found contacts as `auto_found`. One already known for the company is left as it is. Returns how many were new. */
    async insertFound(companyId: string, sourceUrl: string, found: Array<{ channel: string; value: string; snippet: string }>, at: Date): Promise<number> {
      if (found.length === 0) return 0;
      const inserted = await db
        .insert(companyContacts)
        .values(found.map((f) => ({ id: newId('companyContact'), companyId, channel: f.channel, value: f.value, sourceUrl, snippet: f.snippet, status: 'auto_found' as const, foundBy: 'discovery', foundAt: at })))
        .onConflictDoNothing()
        .returning({ id: companyContacts.id });
      return inserted.length;
    },

    async countFound(): Promise<number> {
      const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(companyContacts).where(eq(companyContacts.status, 'auto_found'));
      return Number(row?.n ?? 0);
    },

    /** Found contacts waiting for review, newest first. */
    async listFound(limit: number): Promise<FoundContactRow[]> {
      return db
        .select({
          id: companyContacts.id,
          companyId: companyContacts.companyId,
          companyName: companies.name,
          domain: sql<string | null>`${companies.domains}[1]`,
          channel: companyContacts.channel,
          value: companyContacts.value,
          sourceUrl: companyContacts.sourceUrl,
          snippet: companyContacts.snippet,
          status: companyContacts.status,
          foundBy: companyContacts.foundBy,
          foundAt: companyContacts.foundAt,
        })
        .from(companyContacts)
        .innerJoin(companies, eq(companies.id, companyContacts.companyId))
        .where(eq(companyContacts.status, 'auto_found'))
        .orderBy(desc(companyContacts.foundAt), asc(companyContacts.id))
        .limit(limit);
    },
  };
}

export type ContactsRepository = ReturnType<typeof createContactsRepository>;
