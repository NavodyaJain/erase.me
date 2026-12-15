import { createHash } from 'node:crypto';
import { and, arrayOverlaps, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import { companies, inboxes, scans, userCompanies, users } from '../../db/schema/index.js';

export interface InboxRow {
  id: string;
  userId: string;
  email: string;
  status: 'connected' | 'disconnected' | 'error';
  tokenCiphertext: string | null;
  tokenKeyId: string | null;
  scopes: string[];
  connectedAt: Date;
  lastScanAt: Date | null;
  autoResyncHours: number;
  autoResyncNoticeSeenAt: Date | null;
}

export interface ScanRow {
  id: string;
  inboxId: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  progressPct: number;
  foundCount: number;
  startedAt: Date | null;
  finishedAt: Date | null;
  cursor: string | null;
  errorCode: string | null;
  createdAt: Date;
}

export interface Detection {
  domain: string;
  firstSeen: Date;
  lastSeen: Date;
  signals: string[];
  /** The latest receipt or transactional message in this batch. */
  lastTransactionalAt?: Date;
}

export interface DetectedCompany {
  /** The detected-company id (`ucm_...`) the API uses. */
  id: string;
  company: string;
  domain: string;
  firstSeen: Date;
  lastSeen: Date;
  signals: string[];
  status: 'active' | 'not_mine' | 'requested';
  /** When the company was first found, and whether that was in the latest finished scan (not the first). */
  foundAt?: Date;
  newSinceLastScan?: boolean;
  grievanceStatus?: 'unknown' | 'verified' | 'bounced' | 'auto_found';
  grievanceChannel?: string;
  grievanceEmail?: string | null;
  grievanceFormUrl?: string | null;
  grievanceSource?: string | null;
  grievanceVerifiedOn?: string | null;
  grievanceFoundOn?: string | null;
  /** When the row last changed. For a company marked "not mine", when it was marked. */
  updatedAt?: Date;
  mustKeep: boolean;
  /** May have to keep records by law (ADR 0007). Optional so older fixtures stay valid; absent means false. */
  mayKeepRecords?: boolean;
  category: string;
  inboxId: string;
  /** The company's own account-deletion page, from the catalog. */
  selfServeUrl: string | null;
  /** When the user chose "keep". */
  keptAt: Date | null;
  /** The latest receipt or transactional message, when the scan has recorded one. */
  lastTransactionalAt: Date | null;
}

const inboxColumns = {
  id: inboxes.id,
  userId: inboxes.userId,
  email: inboxes.email,
  status: inboxes.status,
  tokenCiphertext: inboxes.tokenCiphertext,
  tokenKeyId: inboxes.tokenKeyId,
  scopes: inboxes.scopes,
  connectedAt: inboxes.connectedAt,
  lastScanAt: inboxes.lastScanAt,
  autoResyncHours: inboxes.autoResyncHours,
  autoResyncNoticeSeenAt: inboxes.autoResyncNoticeSeenAt,
};

const scanColumns = {
  id: scans.id,
  inboxId: scans.inboxId,
  status: scans.status,
  progressPct: scans.progressPct,
  foundCount: scans.foundCount,
  startedAt: scans.startedAt,
  finishedAt: scans.finishedAt,
  cursor: scans.cursor,
  errorCode: scans.errorCode,
  createdAt: scans.createdAt,
};

/** Slug from a registrable domain: `shop.co.in` -> `shop-co-in`. */
export function slugFor(domain: string): string {
  return domain.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** `my-shop.com` -> `My Shop`. A placeholder name for a company the catalog does not know yet. */
export function nameFor(domain: string): string {
  const label = domain.split('.')[0] ?? domain;
  return label
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** The only code that touches inboxes, scans and detected companies. */
export function createGmailRepository(db: Db) {
  return {
    /** The user's sign-in address and every inbox address: senders that are the user themselves. */
    async listOwnAddresses(userId: string): Promise<string[]> {
      const [u] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId));
      const boxes = await db.select({ email: inboxes.email }).from(inboxes).where(eq(inboxes.userId, userId));
      return [...new Set([u?.email, ...boxes.map((b) => b.email)].filter((e): e is string => Boolean(e)).map((e) => e.toLowerCase()))];
    },

    async listInboxes(userId: string): Promise<InboxRow[]> {
      return db.select(inboxColumns).from(inboxes).where(eq(inboxes.userId, userId)).orderBy(inboxes.connectedAt);
    },

    /** Ownership is part of the query: another user's inbox looks like a missing one. */
    async findOwnedInbox(userId: string, inboxId: string): Promise<InboxRow | undefined> {
      const [row] = await db
        .select(inboxColumns)
        .from(inboxes)
        .where(and(eq(inboxes.id, inboxId), eq(inboxes.userId, userId)));
      return row;
    },

    async findInbox(inboxId: string): Promise<InboxRow | undefined> {
      const [row] = await db.select(inboxColumns).from(inboxes).where(eq(inboxes.id, inboxId));
      return row;
    },

    async findInboxByEmail(userId: string, email: string): Promise<InboxRow | undefined> {
      const [row] = await db
        .select(inboxColumns)
        .from(inboxes)
        .where(and(eq(inboxes.userId, userId), eq(inboxes.email, email)));
      return row;
    },

    async countConnected(userId: string): Promise<number> {
      const [row] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(inboxes)
        .where(and(eq(inboxes.userId, userId), ne(inboxes.status, 'disconnected')));
      return row?.n ?? 0;
    },

    async saveConnectedInbox(row: {
      id: string;
      userId: string;
      email: string;
      tokenCiphertext: string;
      tokenKeyId: string;
      scopes: string[];
      now: Date;
    }): Promise<void> {
      await db
        .insert(inboxes)
        .values({
          id: row.id,
          userId: row.userId,
          email: row.email,
          status: 'connected',
          tokenCiphertext: row.tokenCiphertext,
          tokenKeyId: row.tokenKeyId,
          scopes: row.scopes,
          connectedAt: row.now,
        })
        .onConflictDoUpdate({
          target: [inboxes.userId, inboxes.email],
          set: {
            status: 'connected',
            tokenCiphertext: row.tokenCiphertext,
            tokenKeyId: row.tokenKeyId,
            scopes: row.scopes,
            connectedAt: row.now,
            disconnectedAt: null,
            purgeAfter: null,
            updatedAt: row.now,
          },
        });
    },

    /** Drops the token and starts the retention clock (inboxes_disconnected_dropped_token). */
    async markDisconnected(inboxId: string, now: Date, purgeAfter: Date): Promise<void> {
      await db
        .update(inboxes)
        .set({
          status: 'disconnected',
          tokenCiphertext: null,
          tokenKeyId: null,
          disconnectedAt: now,
          purgeAfter,
          updatedAt: now,
        })
        .where(eq(inboxes.id, inboxId));
    },

    /** The grant was revoked or expired at Google. Scans stop until the user reconnects. */
    async markInboxError(inboxId: string, now: Date): Promise<void> {
      await db.update(inboxes).set({ status: 'error', updatedAt: now }).where(eq(inboxes.id, inboxId));
    },

    /** A scan finished: remember when, and clear any back-off. */
    async setLastScan(inboxId: string, at: Date): Promise<void> {
      await db.update(inboxes).set({ lastScanAt: at, resyncFailures: 0, resyncRetryAt: null, updatedAt: at }).where(eq(inboxes.id, inboxId));
    },

    /** A scan failed: the next automatic try waits longer each time (`retryAfterMs` of the new failure count). */
    async noteScanFailure(inboxId: string, now: Date, retryAfterMs: (failures: number) => number): Promise<void> {
      const [row] = await db.select({ failures: inboxes.resyncFailures }).from(inboxes).where(eq(inboxes.id, inboxId));
      const failures = (row?.failures ?? 0) + 1;
      await db.update(inboxes).set({ resyncFailures: failures, resyncRetryAt: new Date(now.getTime() + retryAfterMs(failures)), updatedAt: now }).where(eq(inboxes.id, inboxId));
    },

    /** The person's schedule choice. Ownership is part of the query. Turning it on again starts the notice afresh only if never seen. */
    async setAutoResync(userId: string, inboxId: string, hours: number): Promise<boolean> {
      const rows = await db
        .update(inboxes)
        .set({ autoResyncHours: hours, updatedAt: sql`now()` })
        .where(and(eq(inboxes.id, inboxId), eq(inboxes.userId, userId)))
        .returning({ id: inboxes.id });
      return rows.length > 0;
    },

    async markAutoResyncNoticeSeen(userId: string, inboxId: string, at: Date): Promise<boolean> {
      const rows = await db
        .update(inboxes)
        .set({ autoResyncNoticeSeenAt: sql`coalesce(${inboxes.autoResyncNoticeSeenAt}, ${at})`, updatedAt: at })
        .where(and(eq(inboxes.id, inboxId), eq(inboxes.userId, userId)))
        .returning({ id: inboxes.id });
      return rows.length > 0;
    },

    /**
     * Inboxes whose automatic rescan is due: connected, the owner active, a schedule chosen, the last scan old enough, no
     * scan running, and not in a back-off. An inbox never scanned is left to the first scan.
     */
    async listDueForResync(now: Date, limit: number): Promise<Array<{ id: string; userId: string }>> {
      const result = await db.execute<{ id: string; user_id: string }>(sql`
        SELECT i.id, i.user_id
          FROM inboxes i
          JOIN users u ON u.id = i.user_id AND u.status = 'active'
         WHERE i.status = 'connected'
           AND i.auto_resync_hours > 0
           AND i.last_scan_at IS NOT NULL
           AND i.last_scan_at + make_interval(hours => i.auto_resync_hours) <= ${now}::timestamptz
           AND (i.resync_retry_at IS NULL OR i.resync_retry_at <= ${now}::timestamptz)
           AND NOT EXISTS (SELECT 1 FROM scans s WHERE s.inbox_id = i.id AND s.status IN ('queued', 'running'))
         ORDER BY i.last_scan_at ASC, i.id
         LIMIT ${limit}`);
      return result.rows.map((r) => ({ id: r.id, userId: r.user_id }));
    },

    /** Inboxes that may still hold a token, for account deletion. */
    async listTokenHolders(userId: string): Promise<InboxRow[]> {
      return db
        .select(inboxColumns)
        .from(inboxes)
        .where(and(eq(inboxes.userId, userId), ne(inboxes.status, 'disconnected')));
    },

    // ---- scans ----

    /** Returns the new scan, or the active one if there already is one (one active scan per inbox). */
    async createScan(inboxId: string): Promise<{ scan: ScanRow; created: boolean }> {
      const inserted = await db
        .insert(scans)
        .values({ id: newId('scan'), inboxId, status: 'queued' })
        .onConflictDoNothing()
        .returning(scanColumns);
      if (inserted[0]) return { scan: inserted[0], created: true };
      const [active] = await db
        .select(scanColumns)
        .from(scans)
        .where(and(eq(scans.inboxId, inboxId), inArray(scans.status, ['queued', 'running'])));
      if (!active) throw new Error('scan insert conflicted but no active scan found');
      return { scan: active, created: false };
    },

    async findScan(scanId: string): Promise<ScanRow | undefined> {
      const [row] = await db.select(scanColumns).from(scans).where(eq(scans.id, scanId));
      return row;
    },

    async latestScan(inboxId: string): Promise<ScanRow | undefined> {
      const [row] = await db
        .select(scanColumns)
        .from(scans)
        .where(eq(scans.inboxId, inboxId))
        .orderBy(desc(scans.createdAt), desc(scans.id))
        .limit(1);
      return row;
    },

    async listActiveScans(): Promise<ScanRow[]> {
      return db.select(scanColumns).from(scans).where(inArray(scans.status, ['queued', 'running']));
    },

    async markScanRunning(scanId: string, now: Date): Promise<void> {
      await db
        .update(scans)
        .set({ status: 'running', startedAt: sql`coalesce(${scans.startedAt}, ${now.toISOString()}::timestamptz)` })
        .where(and(eq(scans.id, scanId), inArray(scans.status, ['queued', 'running'])));
    },

    /** Progress never goes backwards, even if a resumed run re-estimates. */
    async saveScanProgress(scanId: string, p: { cursor: string | null; progressPct: number; foundCount: number }): Promise<void> {
      await db
        .update(scans)
        .set({
          cursor: p.cursor,
          progressPct: sql`greatest(${scans.progressPct}, ${p.progressPct})`,
          foundCount: p.foundCount,
        })
        .where(and(eq(scans.id, scanId), eq(scans.status, 'running')));
    },

    async finishScan(scanId: string, foundCount: number, now: Date): Promise<void> {
      await db
        .update(scans)
        .set({ status: 'done', progressPct: 100, foundCount, finishedAt: now, cursor: null })
        .where(and(eq(scans.id, scanId), eq(scans.status, 'running')));
    },

    async failScan(scanId: string, errorCode: string, now: Date): Promise<void> {
      await db
        .update(scans)
        .set({ status: 'failed', errorCode, finishedAt: now })
        .where(and(eq(scans.id, scanId), inArray(scans.status, ['queued', 'running'])));
    },

    async failActiveScansForInbox(inboxId: string, errorCode: string, now: Date): Promise<void> {
      await db
        .update(scans)
        .set({ status: 'failed', errorCode, finishedAt: now })
        .where(and(eq(scans.inboxId, inboxId), inArray(scans.status, ['queued', 'running'])));
    },

    // ---- detected companies ----

    /**
     * Idempotent: the same detections can be applied any number of times (F2-AC2). Dates widen, signals
     * union, and a company the user marked "not mine" keeps that status (F2-AC3).
     */
    async upsertDetections(userId: string, inboxId: string, detections: Detection[]): Promise<void> {
      if (detections.length === 0) return;
      const companyIds = await resolveCompanies(db, detections.map((d) => d.domain));
      const rows = detections.flatMap((d) => {
        const company = companyIds.get(d.domain);
        return company
          ? [
              {
                id: newId('userCompany'),
                userId,
                companyId: company.id,
                inboxId,
                firstSeen: d.firstSeen,
                lastSeen: d.lastSeen,
                signalTypes: d.signals,
                lastTransactionalAt: d.lastTransactionalAt ?? null,
                // A must-keep company (for example the account provider) is flagged so no deletion is offered.
                ...(company.mustKeep ? { riskLevel: 'must_keep' as const } : {}),
              },
            ]
          : [];
      });
      if (rows.length === 0) return;
      await db
        .insert(userCompanies)
        .values(rows)
        .onConflictDoUpdate({
          target: [userCompanies.userId, userCompanies.companyId],
          set: {
            firstSeen: sql`least(${userCompanies.firstSeen}, excluded.first_seen)`,
            lastSeen: sql`greatest(${userCompanies.lastSeen}, excluded.last_seen)`,
            signalTypes: sql`array(select distinct unnest(${userCompanies.signalTypes} || excluded.signal_types) order by 1)`,
            // greatest() ignores NULL, so a batch with no receipt never erases a date already recorded.
            lastTransactionalAt: sql`greatest(${userCompanies.lastTransactionalAt}, excluded.last_transactional_at)`,
            riskLevel: sql`coalesce(excluded.risk_level, ${userCompanies.riskLevel})`,
            // For a company marked "not mine" this stays the time it was marked: a later scan does not move it.
            updatedAt: sql`case when ${userCompanies.status} = 'not_mine' then ${userCompanies.updatedAt} else now() end`,
          },
        });
    },

    /** Detected companies for a user, newest activity first. Company fields and dates only. */
    async listDetections(userId: string, inboxId?: string): Promise<DetectedCompany[]> {
      return db
        .select({
          id: userCompanies.id,
          updatedAt: userCompanies.updatedAt,
          company: companies.name,
          domain: sql<string>`${companies.domains}[1]`,
          firstSeen: userCompanies.firstSeen,
          lastSeen: userCompanies.lastSeen,
          signals: userCompanies.signalTypes,
          status: userCompanies.status,
          mustKeep: companies.mustKeep,
          mayKeepRecords: companies.mayKeepRecords,
          category: companies.category,
          inboxId: userCompanies.inboxId,
          selfServeUrl: companies.selfServeUrl,
          foundAt: userCompanies.createdAt,
          // A company is new when its row appeared during the latest finished scan of its inbox, and an earlier scan exists.
          newSinceLastScan: sql<boolean>`(
            (SELECT count(*) FROM scans s WHERE s.inbox_id = ${userCompanies.inboxId} AND s.status = 'done') >= 2
            AND ${userCompanies.createdAt} >= (SELECT max(coalesce(s.started_at, s.created_at)) FROM scans s WHERE s.inbox_id = ${userCompanies.inboxId} AND s.status = 'done'))`,
          grievanceStatus: companies.grievanceStatus,
          grievanceChannel: companies.grievanceChannel,
          grievanceEmail: companies.grievanceEmail,
          grievanceFormUrl: companies.grievanceFormUrl,
          grievanceSource: companies.grievanceSource,
          grievanceVerifiedOn: companies.grievanceVerifiedOn,
          grievanceFoundOn: companies.grievanceFoundOn,
          keptAt: userCompanies.keptAt,
          lastTransactionalAt: userCompanies.lastTransactionalAt,
        })
        .from(userCompanies)
        .innerJoin(companies, eq(companies.id, userCompanies.companyId))
        .where(inboxId ? and(eq(userCompanies.userId, userId), eq(userCompanies.inboxId, inboxId)) : eq(userCompanies.userId, userId))
        .orderBy(desc(userCompanies.lastSeen), companies.name);
    },
  };
}
export type GmailRepository = ReturnType<typeof createGmailRepository>;

/**
 * Maps registrable domains to company ids. A domain the catalog already lists uses that company.
 * Unknown domains get a placeholder company with no grievance contact, which blocks drafting until
 * the owner adds a reviewed catalog entry (docs/OPEN-QUESTIONS.md).
 */
async function resolveCompanies(db: Db, domains: string[]): Promise<Map<string, { id: string; mustKeep: boolean }>> {
  const out = new Map<string, { id: string; mustKeep: boolean }>();
  const known = await db
    .select({ id: companies.id, domains: companies.domains, mustKeep: companies.mustKeep })
    .from(companies)
    .where(arrayOverlaps(companies.domains, domains));
  for (const c of known) for (const d of c.domains) if (domains.includes(d) && !out.has(d)) out.set(d, { id: c.id, mustKeep: c.mustKeep });

  for (const domain of domains) {
    if (out.has(domain)) continue;
    let slug = slugFor(domain);
    for (let attempt = 0; attempt < 2; attempt++) {
      await db
        .insert(companies)
        .values({ id: newId('company'), slug, name: nameFor(domain), domains: [domain], category: 'other' })
        .onConflictDoNothing();
      const [row] = await db
        .select({ id: companies.id, domains: companies.domains, mustKeep: companies.mustKeep })
        .from(companies)
        .where(eq(companies.slug, slug));
      if (row?.domains.includes(domain)) {
        out.set(domain, { id: row.id, mustKeep: row.mustKeep });
        break;
      }
      // The slug belongs to a different domain: disambiguate deterministically.
      slug = `${slugFor(domain)}-${createHash('sha1').update(domain).digest('hex').slice(0, 6)}`;
    }
  }
  return out;
}
