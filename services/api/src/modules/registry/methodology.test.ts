import { describe, expect, it } from 'vitest';
import {
  METHODOLOGY_VERSIONS,
  classifyRequest,
  describeMethodology,
  isCounted,
  methodologyOn,
  replyDays,
  windowStart,
  type RequestFacts,
} from './methodology.js';

const m = METHODOLOGY_VERSIONS[0]!;
const NOW = new Date('2026-12-14T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);

const sent = (over: Partial<RequestFacts> = {}): RequestFacts => ({
  channel: 'email',
  realSend: true,
  sentAt: daysAgo(40),
  bounced: false,
  firstCompanyReplyAt: null,
  latestOutcome: null,
  ...over,
});

describe('registry methodology (10.1)', () => {
  it('version 1 holds the PRD thresholds', () => {
    expect(m).toMatchObject({ version: 1, minRequests: 10, minDistinctUsers: 5, windowMonths: 12, replyWindowDays: 30 });
    expect(methodologyOn(NOW).version).toBe(1);
    // Before any version took effect, the first one still applies.
    expect(methodologyOn(new Date('2026-01-01T00:00:00Z')).version).toBe(1);
  });

  it('versions are numbered in order and dated in order', () => {
    METHODOLOGY_VERSIONS.forEach((v, i) => {
      expect(v.version).toBe(i + 1);
      if (i > 0) expect(v.effectiveFrom > METHODOLOGY_VERSIONS[i - 1]!.effectiveFrom).toBe(true);
    });
  });

  it('a reported answer counts only with a reply from the company’s domain (F9-AC3)', () => {
    const reply = daysAgo(35);
    expect(classifyRequest(sent({ firstCompanyReplyAt: reply, latestOutcome: 'confirmed_erased' }), NOW, m)).toBe('reported_erased');
    expect(classifyRequest(sent({ firstCompanyReplyAt: reply, latestOutcome: 'refused' }), NOW, m)).toBe('reported_refused');
    expect(classifyRequest(sent({ firstCompanyReplyAt: reply, latestOutcome: 'needs_more_info' }), NOW, m)).toBe('reported_info_requested');
    expect(classifyRequest(sent({ firstCompanyReplyAt: reply, latestOutcome: 'legal_reason_cited' }), NOW, m)).toBe('reported_legal_reason');
    // The same reports with no company reply change nothing: the request counts as if nothing had been reported.
    for (const latestOutcome of ['confirmed_erased', 'refused', 'needs_more_info', 'legal_reason_cited'] as const) {
      expect(classifyRequest(sent({ latestOutcome }), NOW, m)).toBe('no_reply');
      expect(classifyRequest(sent({ latestOutcome, sentAt: daysAgo(3) }), NOW, m)).toBe('in_progress');
    }
  });

  it('a company reply with no report, or a report taken back, is "replied, no answer reported"', () => {
    expect(classifyRequest(sent({ firstCompanyReplyAt: daysAgo(39) }), NOW, m)).toBe('replied_no_answer');
    expect(classifyRequest(sent({ firstCompanyReplyAt: daysAgo(39), latestOutcome: 'no_answer_yet' }), NOW, m)).toBe('replied_no_answer');
  });

  it('a request is in progress until the reply window ends or the company replies (rule 4)', () => {
    expect(classifyRequest(sent({ sentAt: daysAgo(29.9) }), NOW, m)).toBe('in_progress');
    expect(classifyRequest(sent({ sentAt: daysAgo(30) }), NOW, m)).toBe('no_reply');
    expect(classifyRequest(sent({ sentAt: daysAgo(2), firstCompanyReplyAt: daysAgo(1) }), NOW, m)).toBe('replied_no_answer');
  });

  it('web forms, test sends and bounces are excluded, before anything else (rule 5)', () => {
    const answered = { firstCompanyReplyAt: daysAgo(35), latestOutcome: 'confirmed_erased' as const };
    expect(classifyRequest(sent({ ...answered, channel: 'web_form' }), NOW, m)).toBe('excluded_web_form');
    expect(classifyRequest(sent({ ...answered, realSend: false }), NOW, m)).toBe('excluded_test_send');
    expect(classifyRequest(sent({ ...answered, bounced: true }), NOW, m)).toBe('excluded_bounced');
    expect(isCounted('excluded_bounced')).toBe(false);
    expect(isCounted('in_progress')).toBe(false);
    expect(isCounted('no_reply')).toBe(true);
    expect(isCounted('reported_legal_reason')).toBe(true);
  });

  it('counts reply days from sending to the first company reply', () => {
    expect(replyDays(sent({ sentAt: daysAgo(10), firstCompanyReplyAt: daysAgo(7) }))).toBeCloseTo(3);
    expect(replyDays(sent())).toBeNull();
  });

  it('the rolling window covers the last 12 months up to today', () => {
    expect(windowStart(NOW, m).toISOString()).toBe('2025-12-15T00:00:00.000Z');
    expect(windowStart(new Date('2027-03-01T05:00:00Z'), m).toISOString()).toBe('2026-03-02T00:00:00.000Z');
  });

  it('the page text keeps to the wording rules (PRD 4.4, F9-AC4, F9b-AC1)', () => {
    const text = JSON.stringify(describeMethodology(m));
    expect(text).not.toMatch(/\b(?:non-?compliant|compliant|violating|illegal|honou?red|guaranteed)\b/i); // banned-words:ignore (the words this checks are absent)
    expect(text).toContain('reported by users');
    expect(text).toContain('This is not a legal finding or a compliance rating.');
    expect(describeMethodology(m).history).toEqual([{ version: 1, effectiveFrom: '2026-12-14', change: 'First version.' }]);
  });
});
