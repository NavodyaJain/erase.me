import type { OutcomeValue } from '../requests/outcomes.js';

/**
 * How the public registry counts requests (ROADMAP 10.1, PRD F9 and F9b, ADR 0011). Each version is fixed once
 * published: a change to a rule or a threshold is a new version, added at the end of METHODOLOGY_VERSIONS with its date
 * and what changed, so every published number can say which rules made it. Versions live here, in code, so a change is
 * reviewed like any other change.
 *
 * Everything here is about requests sent through Erase.me. Nothing here rates or certifies a company's legal compliance.
 */
export interface Methodology {
  version: number;
  /** The UTC day this version took effect. */
  effectiveFrom: string;
  /** A company is shown only with at least this many counted requests... */
  minRequests: number;
  /** ...from at least this many different people (PRD F9b rule 1, [ASSUMPTION]). */
  minDistinctUsers: number;
  /** The rolling window, by the day a request was sent (rule 3). */
  windowMonths: number;
  /** A company has this many days to reply before a request counts as "no reply detected" (rule 4). */
  replyWindowDays: number;
  /** What changed from the version before, in a sentence. */
  change: string;
}

export const METHODOLOGY_VERSIONS: readonly Methodology[] = [
  {
    version: 1,
    effectiveFrom: '2026-12-14',
    minRequests: 10,
    minDistinctUsers: 5,
    windowMonths: 12,
    replyWindowDays: 30,
    change: 'First version.',
  },
];

/** The version in effect on a day: the latest one that took effect on or before it. */
export function methodologyOn(now: Date): Methodology {
  const day = now.toISOString().slice(0, 10);
  let current = METHODOLOGY_VERSIONS[0] as Methodology;
  for (const m of METHODOLOGY_VERSIONS) if (m.effectiveFrom <= day) current = m;
  return current;
}

/** What the registry knows about one request. Ids, times and codes only: never text, an address or a name. */
export interface RequestFacts {
  channel: 'email' | 'web_form';
  /** The first request was sent from the person's own Gmail for real (not by the development or test sender). */
  realSend: boolean;
  sentAt: Date;
  /** The grievance contact bounced: our failure, not the company's (rule 5). */
  bounced: boolean;
  /** The first reply on the thread from the company's own domain that was not an automatic reply. Headers only. */
  firstCompanyReplyAt: Date | null;
  /** The person's latest report about the answer, if any. */
  latestOutcome: OutcomeValue | null;
}

/**
 * Where one request lands. Exactly one of these per sent request:
 * - `excluded_*`: counted in no rate; the exclusion counts are shown on the methodology page (rule 5).
 * - `in_progress`: younger than the reply window with no reply yet; counted in no rate (rule 4).
 * - the rest are the counted requests every rate is a share of.
 */
export const REQUEST_CATEGORIES = [
  'excluded_web_form',
  'excluded_test_send',
  'excluded_bounced',
  'in_progress',
  'no_reply',
  'replied_no_answer',
  'reported_erased',
  'reported_refused',
  'reported_info_requested',
  'reported_legal_reason',
] as const;
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];

const REPORTED: Partial<Record<OutcomeValue, RequestCategory>> = {
  confirmed_erased: 'reported_erased',
  refused: 'reported_refused',
  needs_more_info: 'reported_info_requested',
  legal_reason_cited: 'reported_legal_reason',
};

const DAY_MS = 86_400_000;

/**
 * The evidence rule (ADR 0011, F9-AC3): what a person reports about the answer counts only when a reply from the
 * company's own domain, not an automatic one, was found on the request's thread. A report without one changes nothing:
 * the request counts as if nothing had been reported. A request sent through a web form has no thread, so it is in no
 * rate at all.
 */
export function classifyRequest(r: RequestFacts, now: Date, m: Methodology): RequestCategory {
  if (r.channel === 'web_form') return 'excluded_web_form';
  if (!r.realSend) return 'excluded_test_send';
  if (r.bounced) return 'excluded_bounced';
  if (r.firstCompanyReplyAt) return (r.latestOutcome && REPORTED[r.latestOutcome]) || 'replied_no_answer';
  return now.getTime() - r.sentAt.getTime() < m.replyWindowDays * DAY_MS ? 'in_progress' : 'no_reply';
}

/** Days from sending to the first company reply, for "Replies in" (the median of these). Null when there is none. */
export function replyDays(r: RequestFacts): number | null {
  return r.firstCompanyReplyAt ? Math.max(0, (r.firstCompanyReplyAt.getTime() - r.sentAt.getTime()) / DAY_MS) : null;
}

export const isCounted = (c: RequestCategory): boolean => !c.startsWith('excluded_') && c !== 'in_progress';

/** The first day of the rolling window that ends on `now`'s UTC day (inclusive). */
export function windowStart(now: Date, m: Methodology): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m.windowMonths, now.getUTCDate() + 1));
  return d;
}

/**
 * The methodology page's content (F9b rule 8). Labels and the disclaimer are the PRD's own words; the definitions and
 * limitations restate the rules above. This text needs legal review before the registry is public (PRD F9b).
 */
export function describeMethodology(m: Methodology) {
  return {
    version: m.version,
    effectiveFrom: m.effectiveFrom,
    title: 'How companies respond to deletion requests',
    disclaimer: 'Based on requests sent through Erase.me. This is not a legal finding or a compliance rating.',
    thresholds: {
      minRequests: m.minRequests,
      minDistinctUsers: m.minDistinctUsers,
      windowMonths: m.windowMonths,
      replyWindowDays: m.replyWindowDays,
    },
    evidence:
      'A reported answer counts only when a reply from the company’s own domain was found on the request’s email thread, from the message headers. Automatic replies are not evidence. The text of a reply is never read for this.',
    labels: {
      reported_erased: 'Reported erased · reported by users',
      reported_refused: 'Reported refused · reported by users',
      reported_info_requested: 'Reported: asked for more information · reported by users',
      reported_legal_reason: 'Company cited a legal record-keeping reason · reported by users',
      replied_no_answer: 'Replied, no answer reported',
      no_reply: `No reply detected after ${m.replyWindowDays} days`,
    },
    definitions: [
      `A request counts once it was approved and sent from the person’s own Gmail, and the company has had ${m.replyWindowDays} days or has replied. Younger requests with no reply are in progress and count in no rate.`,
      'Replies in: the median number of days from sending to the first reply from the company’s domain.',
      'Each share is of the counted requests, rounded to a whole percent, and is shown with the number of requests and the dates it covers.',
      `A company is shown only with ${m.minRequests} or more counted requests from at least ${m.minDistinctUsers} different people in the last ${m.windowMonths} months. Below that: not enough requests yet.`,
      'A report that the company cited a legal record-keeping reason has its own label and is never counted as a refusal.',
    ],
    exclusions: [
      'Requests sent through a company’s web form: there is no email thread, so neither a reply nor silence can be detected.',
      'Requests whose grievance address bounced: that is our failure, not the company’s.',
      'Requests sent while testing Erase.me, which never reach a company.',
    ],
    limitations: [
      'A self-selected sample: the numbers reflect people who use Erase.me, not all of a company’s customers.',
      'Answers are what people reported, not facts about a company.',
      'The DPDP Act’s provisions on the rights of data principals are not yet in force, so nothing here says a legal deadline was missed.',
      'No person, request or email is ever published.',
    ],
    history: METHODOLOGY_VERSIONS.filter((v) => v.version <= m.version).map((v) => ({ version: v.version, effectiveFrom: v.effectiveFrom, change: v.change })),
  };
}
export type MethodologyDescription = ReturnType<typeof describeMethodology>;
