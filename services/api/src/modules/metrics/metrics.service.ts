import { MetricsQueryParams } from '../../contract/schemas.js';
import type { AuditRepository } from '../audit/audit.repository.js';
import type { MetricsRepository } from './metrics.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface MetricsReport {
  from: string;
  to: string;
  generatedAt: string;
  activation: { signedUp: number; connectedGmail: number; share: number | null };
  timeToFirstRequest: { people: number; medianMinutes: number | null };
  requestsPerUser: { requestsSent: number; people: number; average: number | null };
  replyRate: { requests: number; replied: number; share: number | null };
  reportedErasureRate: { reported: number; confirmedErased: number; share: number | null };
  approvalBeforeSend: { requestsSent: number; approvedFirst: number; share: number | null };
  draftEditRate: { requestsSent: number; edited: number; share: number | null };
  sentByFakeSender: number;
}

const ratio = (n: number, d: number, places = 4): number | null => (d === 0 ? null : Math.round((n / d) * 10 ** places) / 10 ** places);
const isoDay = (d: Date): string => d.toISOString().slice(0, 10);

/** The range a report covers: UTC days, `to` inclusive, 30 days up to today unless asked otherwise. */
export function metricsRange(now: Date, q: { from?: string; to?: string }): { from: string; to: string } {
  const to = q.to ?? isoDay(now);
  const from = q.from ?? isoDay(new Date(Date.parse(to) - 29 * DAY_MS));
  return { from, to };
}

/**
 * The success measures of PRD section 10 (roadmap 11.1), counted from request records. Numbers only: no person, company,
 * address or text appears in a report, and the measures are never logged. Every report is itself audited.
 */
export class MetricsService {
  constructor(
    private readonly repo: MetricsRepository,
    private readonly audit: AuditRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Fills in the default range, checks the 366-day limit, records the look, then counts. */
  async report(q: { from?: string; to?: string }, who: { actorType: 'admin' | 'system'; actorId?: string; role?: string; ip?: string; requestId?: string }): Promise<MetricsReport> {
    const range = metricsRange(this.now(), q);
    MetricsQueryParams.parse(range); // throws validation_failed for a range longer than 366 days or one that runs backwards
    const action = who.actorType === 'admin' ? 'admin.metrics.viewed' : 'metrics.reported';
    await this.audit.record({ ...who, action, reason: `${range.from} to ${range.to}` });
    const now = this.now();
    const c = await this.repo.counts(new Date(`${range.from}T00:00:00.000Z`), new Date(Date.parse(`${range.to}T00:00:00.000Z`) + DAY_MS), now);
    return {
      from: range.from,
      to: range.to,
      generatedAt: now.toISOString(),
      activation: { signedUp: c.signedUp, connectedGmail: c.connected, share: ratio(c.connected, c.signedUp) },
      timeToFirstRequest: { people: c.firstSendUsers, medianMinutes: c.medianMinutesToFirstSend === null ? null : Math.round(c.medianMinutesToFirstSend * 10) / 10 },
      requestsPerUser: { requestsSent: c.sent, people: c.sendingUsers, average: ratio(c.sent, c.sendingUsers, 2) },
      replyRate: { requests: c.replyWindowClosed, replied: c.replied, share: ratio(c.replied, c.replyWindowClosed) },
      reportedErasureRate: { reported: c.reported, confirmedErased: c.confirmedErased, share: ratio(c.confirmedErased, c.reported) },
      approvalBeforeSend: { requestsSent: c.sent, approvedFirst: c.approvedFirst, share: ratio(c.approvedFirst, c.sent) },
      draftEditRate: { requestsSent: c.sent, edited: c.edited, share: ratio(c.edited, c.sent) },
      sentByFakeSender: c.sentByFakeSender,
    };
  }
}

const pct = (share: number | null): string => (share === null ? 'none yet' : `${Math.round(share * 1000) / 10}%`);

/** The report as a Markdown table, for the command line. Real numbers, including bad ones (PRD section 10). */
export function formatMetricsReport(r: MetricsReport): string {
  const rows: Array<[string, string, string, string]> = [
    ['Activation', `${r.activation.connectedGmail} of ${r.activation.signedUp} people who signed up connected a Gmail`, pct(r.activation.share), '60% or more'],
    ['Time to first request', `${r.timeToFirstRequest.people} people sent their first request`, r.timeToFirstRequest.medianMinutes === null ? 'none yet' : `${r.timeToFirstRequest.medianMinutes} min median`, '15 min median or less'],
    ['Requests per user', `${r.requestsPerUser.requestsSent} requests from ${r.requestsPerUser.people} people`, r.requestsPerUser.average === null ? 'none yet' : String(r.requestsPerUser.average), '3 or more'],
    ['Reply rate', `${r.replyRate.replied} of ${r.replyRate.requests} requests whose 30 days are over had a reply in time`, pct(r.replyRate.share), 'Track'],
    ['Reported erasure rate', `${r.reportedErasureRate.confirmedErased} of ${r.reportedErasureRate.reported} reported outcomes say the company confirmed erasure`, pct(r.reportedErasureRate.share), 'Track'],
    ['Approval before send', `${r.approvalBeforeSend.approvedFirst} of ${r.approvalBeforeSend.requestsSent} requests had the person’s approval of that exact text first`, pct(r.approvalBeforeSend.share), '100%'],
    ['Draft edit rate', `${r.draftEditRate.edited} of ${r.draftEditRate.requestsSent} requests were edited by the person before sending`, pct(r.draftEditRate.share), 'Track'],
  ];
  const lines = [
    `# Erase.me success measures, ${r.from} to ${r.to} (UTC)`,
    '',
    '| Measure | Count | Result | Target |',
    '| --- | --- | --- | --- |',
    ...rows.map((row) => `| ${row.join(' | ')} |`),
    '',
    `Generated ${r.generatedAt}. Sign-ups count by sign-up day; everything else by the day a request was sent.`,
  ];
  if (r.sentByFakeSender > 0) lines.push(`${r.sentByFakeSender} of the requests were sent by the fake sender (development or test), not by Gmail.`);
  return `${lines.join('\n')}\n`;
}
