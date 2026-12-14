import type { AuditRepository } from '../audit/audit.repository.js';
import { isReportedOutcome, isWaiting, reportedOutcomeOf, type OutcomeValue } from '../requests/outcomes.js';
import type { RequestStatus } from '../requests/state-machine.js';
import type { ExportDraftRow, ExportEventRow, ExportRepository } from './export.repository.js';

/**
 * "Download my data" (PRD F15, ROADMAP 2.9, TRD `GET /v1/me/export`): the companies list and the request history Erase.me
 * holds about the signed-in person, built on demand from their own rows and never stored. It holds no token, secret, Gmail
 * id, thread id, hash or internal id (F15-AC8), and nothing from a reply but counts and the time the first one arrived.
 */
export const EXPORT_FORMAT = 'erase-me-data' as const;
export const EXPORT_VERSION = 1 as const;

export const EXPORT_ABOUT =
  'The companies Erase.me found for you and the requests you made through it, as Erase.me holds them. It does not include the mail in your Gmail: Erase.me never keeps email bodies, and copies of the requests you sent stay in your own Gmail.';

export interface DraftText {
  /** True for the exact text you approved; false for the latest draft when you have not approved one. */
  approved: boolean;
  to: string;
  subject: string;
  body: string;
}

export interface DataExport {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  generatedAt: string;
  about: string;
  companies: Array<{
    name: string;
    domains: string[];
    category: string;
    firstSeen: string;
    lastSeen: string;
    signals: string[];
    status: 'active' | 'not_mine' | 'requested';
    keptAt: string | null;
  }>;
  requests: Array<{
    company: string;
    channel: 'email' | 'web_form';
    status: string;
    createdAt: string;
    sentAt: string | null;
    followupDueAt: string | null;
    outcome: OutcomeValue | null;
    text: DraftText | null;
    followups: Array<{ number: number; status: string; sentAt: string | null; text: DraftText | null }>;
    replies: { count: number; automaticCount: number; firstAt: string | null };
    history: Array<{ at: string; event: string; by: string; outcome?: OutcomeValue }>;
  }>;
}

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);

function textOf(drafts: ExportDraftRow[], approvedHash: string | null): DraftText | null {
  if (drafts.length === 0) return null;
  const approved = approvedHash ? [...drafts].reverse().find((d) => d.draftHash === approvedHash) : undefined;
  const d = approved ?? drafts[drafts.length - 1];
  if (!d) return null;
  return { approved: Boolean(approved), to: d.toEmail, subject: d.subject, body: d.body };
}

/** The outcome as the person reported it, the same way the request view shows it. */
function outcomeOf(status: RequestStatus, events: ExportEventRow[]): OutcomeValue | null {
  const reported = reportedOutcomeOf(status);
  if (reported) return reported;
  if (isWaiting(status)) return 'no_answer_yet';
  if (status === 'closed') {
    const last = [...events].reverse().find((e) => e.type === 'outcome_set');
    const value = last?.payload.outcome;
    return isReportedOutcome(value) ? value : null;
  }
  return null;
}

const groupBy = <T, K>(rows: T[], key: (r: T) => K): Map<K, T[]> => {
  const out = new Map<K, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = out.get(k);
    if (list) list.push(r);
    else out.set(k, [r]);
  }
  return out;
};

export class ExportService {
  constructor(
    private readonly repo: ExportRepository,
    private readonly audit: AuditRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async build(userId: string, requestId: string): Promise<DataExport> {
    const [companies, reqs] = await Promise.all([this.repo.companies(userId), this.repo.requests(userId)]);
    const ids = reqs.map((r) => r.id);
    const [drafts, events, followups, replies] = await Promise.all([this.repo.drafts(ids), this.repo.events(ids), this.repo.followups(ids), this.repo.replies(ids)]);
    const draftsByRequest = groupBy(drafts, (d) => d.requestId);
    const eventsByRequest = groupBy(events, (e) => e.requestId);
    const followupsByRequest = groupBy(followups, (f) => f.requestId);
    const repliesByRequest = groupBy(replies, (r) => r.requestId);

    const out: DataExport = {
      format: EXPORT_FORMAT,
      version: EXPORT_VERSION,
      generatedAt: this.now().toISOString(),
      about: EXPORT_ABOUT,
      companies: companies.map((c) => ({
        name: c.name,
        domains: c.domains,
        category: c.category,
        firstSeen: c.firstSeen.toISOString(),
        lastSeen: c.lastSeen.toISOString(),
        signals: c.signalTypes,
        status: c.status,
        keptAt: iso(c.keptAt),
      })),
      requests: reqs.map((r) => {
        const own = draftsByRequest.get(r.id) ?? [];
        const evs = eventsByRequest.get(r.id) ?? [];
        const lastApproval = [...evs].reverse().find((e) => e.type === 'approved');
        const rep = repliesByRequest.get(r.id) ?? [];
        return {
          company: r.companyName,
          channel: r.channel,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          sentAt: iso(r.sentAt),
          followupDueAt: iso(r.dueAt),
          outcome: outcomeOf(r.status, evs),
          text: textOf(
            own.filter((d) => d.followupId === null),
            lastApproval?.draftHash ?? null,
          ),
          followups: (followupsByRequest.get(r.id) ?? []).map((f) => ({
            number: f.sequence,
            status: f.status,
            sentAt: iso(f.sentAt),
            text: textOf(
              own.filter((d) => d.followupId === f.id),
              f.approvedHash,
            ),
          })),
          replies: { count: rep.filter((x) => !x.automatic).length, automaticCount: rep.filter((x) => x.automatic).length, firstAt: iso(r.firstReplyAt) },
          history: evs.map((e) => {
            const outcome = e.type === 'outcome_set' && (isReportedOutcome(e.payload.outcome) || e.payload.outcome === 'no_answer_yet') ? (e.payload.outcome as OutcomeValue) : undefined;
            return { at: e.createdAt.toISOString(), event: e.type, by: e.actorType, ...(outcome ? { outcome } : {}) };
          }),
        };
      }),
    };

    // What was downloaded is not recorded, only that it was.
    await this.audit.record({ actorType: 'user', actorId: userId, action: 'account.data_exported', targetType: 'user', targetId: userId, requestId });
    return out;
  }
}
