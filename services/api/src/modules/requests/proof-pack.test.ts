import { describe, expect, it } from 'vitest';
import { formatShort, formatTime, proofPackBlocks, renderProofPack, type ProofPackInput } from './proof-pack.js';
import { BANNED_WORDS } from '../../../test/wording.js';

const at = new Date('2026-12-01T09:30:00.000Z');
const base: ProofPackInput = {
  requestId: 'req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA',
  companyName: 'Example Shop',
  channel: 'email',
  sentAt: at,
  dueAt: new Date('2026-12-31T09:30:00.000Z'),
  generatedAt: new Date('2026-12-15T04:00:00.000Z'),
  sentText: { to: 'privacy@example.com', subject: 'Request to erase my personal data', body: 'To the Grievance Officer, Example Shop', hash: 'a'.repeat(64) },
  followups: [],
  events: [{ type: 'sent', actor: 'user', at }],
  replies: { count: 0, automaticCount: 0, firstAt: null, lastAt: null, senderMatch: null },
  labels: [],
  outcome: 'no_answer_yet',
  drafts: [{ version: 1, followup: null, hash: 'a'.repeat(64), createdAt: at, createdBy: 'template', approved: true, sent: true }],
};
const text = (p: ProofPackInput) => proofPackBlocks(p).map((b) => ('text' in b ? b.text : 'label' in b ? `${b.label} ${b.value}` : '')).join('\n');

describe('the proof pack content', () => {
  it('gives times in India time, with UTC beside the send time', () => {
    expect(formatTime(at)).toBe('1 Dec 2026, 15:00 IST (09:30 UTC)');
    expect(formatShort(new Date('2026-12-31T20:00:00.000Z'))).toBe('1 Jan 2027, 01:30 IST');
  });

  it('says a web-form request was copied into the form by the person, not sent by Erase.me', () => {
    const t = text({ ...base, channel: 'web_form', sentText: { ...base.sentText, to: 'https://example.com/privacy/request' } });
    expect(t).toContain('Copied into the company’s web form by you');
    expect(t).toContain('Company’s form https://example.com/privacy/request');
  });

  it('reports the outcome as the person’s, and replies only as times and labels', () => {
    const t = text({ ...base, replies: { count: 1, automaticCount: 1, firstAt: at, lastAt: at, senderMatch: 'company' }, labels: [{ label: 'refused', source: 'admin', at }], outcome: 'refused' });
    expect(t).toContain('1 from a person, 1 automatic');
    expect(t).toContain('Labelled: refuses (checked by Erase.me staff)');
    expect(t).toContain('The company refused (reported by you)');
    expect(t).not.toMatch(BANNED_WORDS);
  });

  it('notes in the file itself when some characters could not be shown', () => {
    const plain = renderProofPack(base);
    expect(plain.replaced).toBe(0);
    expect(plain.bytes.toString('latin1')).not.toContain('could not be shown');
    const hindi = renderProofPack({ ...base, sentText: { ...base.sentText, body: 'नमस्ते' } });
    expect(hindi.bytes.toString('latin1')).toContain('6 character\\(s\\) in this file could not be shown');
  });
});
