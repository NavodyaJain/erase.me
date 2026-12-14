import { classifyRequest, isCounted, methodologyOn, replyDays, windowStart, type Methodology, type RequestCategory } from './methodology.js';
import type { RegistryRepository, RegistryStatsRow } from './registry.repository.js';

export const LEADERBOARD_SORTS = ['best', 'slowest', 'never'] as const;
export type LeaderboardSort = (typeof LEADERBOARD_SORTS)[number];

const DAY_MS = 86_400_000;
const day = (d: Date) => d.toISOString().slice(0, 10);
const pct = (n: number, of: number) => Math.round((n * 100) / of);

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}

const COLUMN: Record<RequestCategory, keyof RegistryStatsRow> = {
  excluded_web_form: 'excludedWebForm',
  excluded_test_send: 'excludedTestSend',
  excluded_bounced: 'excludedBounced',
  in_progress: 'inProgress',
  no_reply: 'noReply',
  replied_no_answer: 'repliedNoAnswer',
  reported_erased: 'reportedErased',
  reported_refused: 'reportedRefused',
  reported_info_requested: 'reportedInfoRequested',
  reported_legal_reason: 'reportedLegalReason',
};

/** A company's public record. Below the methodology's thresholds it says so and carries no number at all (F9-AC1). */
export type CompanyRecord =
  | { slug: string; name: string; enoughRequests: false }
  | {
      slug: string;
      name: string;
      enoughRequests: true;
      /** Counted requests, and the days they were sent on (F9b-AC2). */
      basedOn: number;
      from: string;
      to: string;
      /** Median days to the first reply from the company's domain, rounded. Null when none replied. */
      repliesInDays: number | null;
      /** Whole percents of `basedOn`, each one a separate label. Answers are reported by users. */
      shares: {
        reportedErased: number;
        reportedRefused: number;
        reportedInfoRequested: number;
        reportedLegalReason: number;
        repliedNoAnswer: number;
        noReply: number;
      };
    };

export class RegistryService {
  constructor(
    private readonly repo: RegistryRepository,
    private readonly now: () => Date,
  ) {}

  /**
   * Recomputes every company's numbers from request events under today's methodology (TRD refresh-registry). A company
   * that has numbers but no requests left in the window is set back to zero, so nothing stale stays published.
   */
  async refresh(): Promise<{ companies: number; requests: number; version: number }> {
    const now = this.now();
    const m = methodologyOn(now);
    const from = windowStart(now, m);
    const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + DAY_MS);
    const facts = await this.repo.sentRequests(from, to);

    const byCompany = new Map<string, typeof facts>();
    for (const f of facts) byCompany.set(f.companyId, [...(byCompany.get(f.companyId) ?? []), f]);
    for (const id of await this.repo.companiesWithStats(m.version)) if (!byCompany.has(id)) byCompany.set(id, []);

    const rows: RegistryStatsRow[] = [];
    for (const [companyId, list] of byCompany) {
      const row = emptyRow(companyId, m, day(from), day(new Date(to.getTime() - DAY_MS)), now);
      const users = new Set<string>();
      const days: number[] = [];
      for (const f of list) {
        const c = classifyRequest(f, now, m);
        (row[COLUMN[c]] as number) += 1;
        if (!isCounted(c)) continue;
        row.countedRequests += 1;
        users.add(f.userId);
        const d = replyDays(f);
        if (d !== null) days.push(d);
      }
      row.distinctUsers = users.size;
      const med = median(days);
      row.medianReplyDays = med === null ? null : Math.round(med * 100) / 100;
      rows.push(row);
    }
    await this.repo.upsert(rows);
    return { companies: rows.length, requests: facts.length, version: m.version };
  }

  /** Companies that meet the thresholds, in the order asked for, with the exclusion counts across the registry (rule 5). */
  async leaderboard(sort: LeaderboardSort) {
    const m = methodologyOn(this.now());
    const all = await this.repo.list(m.version);
    const shown = all.filter((s) => meets(s, m));
    const records = shown.map((s) => toRecord(s.slug, s.name, s, m)).filter((r) => r.enoughRequests);
    const replied = (r: (typeof records)[number]) => 100 - r.shares.noReply;
    const byName = (a: (typeof records)[number], b: (typeof records)[number]) => a.name.localeCompare(b.name);
    const slow = (r: (typeof records)[number]) => r.repliesInDays ?? -1;
    const order: Record<LeaderboardSort, (a: (typeof records)[number], b: (typeof records)[number]) => number> = {
      best: (a, b) => replied(b) - replied(a) || (a.repliesInDays ?? Infinity) - (b.repliesInDays ?? Infinity) || byName(a, b),
      slowest: (a, b) => slow(b) - slow(a) || byName(a, b),
      never: (a, b) => b.shares.noReply - a.shares.noReply || byName(a, b),
    };
    const latest = all.reduce<Date | null>((d, s) => (!d || s.refreshedAt > d ? s.refreshedAt : d), null);
    return {
      methodologyVersion: m.version,
      sort,
      refreshedAt: latest ? latest.toISOString() : null,
      companies: records.sort(order[sort]),
      excluded: {
        webForm: all.reduce((n, s) => n + s.excludedWebForm, 0),
        bounced: all.reduce((n, s) => n + s.excludedBounced, 0),
      },
    };
  }

  /** One company's record, or null for a slug the registry does not know. */
  async company(slug: string): Promise<(CompanyRecord & { methodologyVersion: number }) | null> {
    const m = methodologyOn(this.now());
    const found = await this.repo.company(slug, m.version);
    if (!found) return null;
    return { ...toRecord(found.slug, found.name, found.stats, m), methodologyVersion: m.version };
  }
}

function emptyRow(companyId: string, m: Methodology, windowStartDay: string, windowEndDay: string, now: Date) {
  return {
    companyId,
    methodologyVersion: m.version,
    windowStart: windowStartDay,
    windowEnd: windowEndDay,
    countedRequests: 0,
    distinctUsers: 0,
    inProgress: 0,
    excludedWebForm: 0,
    excludedBounced: 0,
    excludedTestSend: 0,
    noReply: 0,
    repliedNoAnswer: 0,
    reportedErased: 0,
    reportedRefused: 0,
    reportedInfoRequested: 0,
    reportedLegalReason: 0,
    medianReplyDays: null as number | null,
    refreshedAt: now,
  } satisfies RegistryStatsRow;
}

const meets = (s: RegistryStatsRow, m: Methodology) => s.countedRequests >= m.minRequests && s.distinctUsers >= m.minDistinctUsers;

function toRecord(slug: string, name: string, s: RegistryStatsRow | null, m: Methodology): CompanyRecord {
  if (!s || !meets(s, m)) return { slug, name, enoughRequests: false };
  const n = s.countedRequests;
  return {
    slug,
    name,
    enoughRequests: true,
    basedOn: n,
    from: s.windowStart,
    to: s.windowEnd,
    repliesInDays: s.medianReplyDays === null || s.medianReplyDays === undefined ? null : Math.round(s.medianReplyDays),
    shares: {
      reportedErased: pct(s.reportedErased, n),
      reportedRefused: pct(s.reportedRefused, n),
      reportedInfoRequested: pct(s.reportedInfoRequested, n),
      reportedLegalReason: pct(s.reportedLegalReason, n),
      repliedNoAnswer: pct(s.repliedNoAnswer, n),
      noReply: pct(s.noReply, n),
    },
  };
}
