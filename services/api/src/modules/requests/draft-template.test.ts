import { describe, expect, it } from 'vitest';
import { STATUTE_CITATION } from './draft-citation.js';
import { hashDraft, isDraftHash } from './draft-hash.js';
import { findSafetyIssues } from './draft-safety.js';
import { renderDraft, SUBJECT } from './draft-template.js';
import { BANNED_WORDS, LEGAL_DEMAND_PHRASES } from '../../../test/wording.js';

const input = { userName: 'Asha Rao', userEmail: 'asha@example.test', companyName: 'Sample Shop', signals: ['welcome', 'list_unsubscribe'] };
const verified = { ...STATUTE_CITATION, verified: true };

describe('renderDraft', () => {
  const d = renderDraft(input);

  it('names the user and registered email, and asks for a written reply', () => {
    expect(d.subject).toBe(SUBJECT);
    expect(d.body).toContain('Name: Asha Rao');
    expect(d.body).toContain('Email address: asha@example.test');
    expect(d.body).toMatch(/what you keep, why, and for how long/);
  });

  it('reads as a request: "would like to ask", "would be grateful", never a deadline', () => {
    expect(d.body).toMatch(/I would like to ask Sample Shop to erase/);
    expect(d.body).toMatch(/I would be grateful for a written reply within 30 days/);
    expect(d.body).not.toMatch(/(?<!I would be grateful for a written reply )within 30 days/);
    expect(d.body).not.toMatch(/\bPlease reply in writing within 30 days\b/);
  });

  it('asks for a short summary of the data held, as an optional extra', () => {
    expect(d.body).toMatch(/If you can, I would also appreciate a short summary of the personal data you hold about me\./);
  });

  it('says the request is also made under the company\'s own privacy policy, generically', () => {
    expect(d.body).toContain('I am also making this request under any erasure process described in your privacy policy.');
  });

  /**
   * Agreement errors a hedge can cause: a second-person subject with a third-person verb ("you likely holds"), a modal with
   * an inflected verb ("may holds"), or a company, which is singular, without it ("that Sample Shop likely hold").
   */
  const GRAMMAR_ERRORS: ReadonlyArray<[string, RegExp]> = [
    ['"you" with a third-person verb', /\byou\s+(?:(?:likely|probably|possibly)\s+)?(?:holds|has|is|was|does|keeps|stores)\b/i],
    ['a modal with an inflected verb', /\b(?:may|might|can|could|would|will)\s+(?:holds|keeps|stores|has)\b/i],
    ['a company without the singular verb', /\bthat (?!you\b)[^,\n]+? likely hold(?!s)\b/i], // no comma between: one clause
    ['a doubled hedge', /\b(likely|may)\s+\1\b/i],
  ];

  it('the grammar check itself catches the mistake it is for, and passes correct sentences', () => {
    const caught = (t: string) => GRAMMAR_ERRORS.filter(([, re]) => re.test(t)).length > 0;
    for (const wrong of ['I think you likely holds an account.', 'I think you may holds my email address.', 'data that Sample Shop likely hold about me.', 'you holds']) expect(caught(wrong), wrong).toBe(true);
    for (const right of ['I think you likely hold an account.', 'I think you may hold my email address.', 'data that Sample Shop likely holds about me.', 'data that Sample Shop may hold about me.', 'data that you may hold', 'From emails that Sample Shop sent to this address, I think you likely hold an account.']) expect(caught(right), right).toBe(false);
  });

  const BOTH = 'an account or purchase record and my email address on a mailing list';
  const CASES: Array<{ signals: string[]; level: 'high' | 'low'; holds: string }> = [
    { signals: ['welcome'], level: 'high', holds: 'an account or purchase record' },
    { signals: ['receipt'], level: 'high', holds: 'an account or purchase record' },
    { signals: ['transactional'], level: 'high', holds: 'an account or purchase record' },
    { signals: ['welcome', 'receipt', 'newsletter'], level: 'high', holds: BOTH },
    { signals: ['receipt', 'list_unsubscribe'], level: 'high', holds: BOTH },
    { signals: ['verify', 'newsletter'], level: 'high', holds: BOTH },
    { signals: ['verify'], level: 'low', holds: 'an account or purchase record' },
    { signals: ['newsletter'], level: 'low', holds: 'my email address on a mailing list' },
    { signals: ['list_unsubscribe'], level: 'low', holds: 'my email address on a mailing list' },
    { signals: ['list_unsubscribe', 'newsletter'], level: 'low', holds: 'my email address on a mailing list' },
    { signals: [], level: 'low', holds: 'my email address' },
  ];
  /** Names that could tempt a plural or a second-person verb, or end a sentence early. */
  const NAMES = ['Sample Shop', 'Sample Brothers', 'Examplo Foods and Sons', 'You Bank', 'Sample Pvt. Ltd.', 'E2E Forms'];

  it.each(CASES.flatMap((c) => NAMES.map((company) => ({ ...c, company, label: `${c.signals.join('+') || 'no signals'} / ${company}` }))))(
    'writes whole, correct sentences about what is held: $label',
    ({ signals, level, holds, company }) => {
      const body = renderDraft({ ...input, signals, companyName: company }).body;
      const lines = body.split('\n');
      const third = level === 'high' ? 'likely holds' : 'may hold';
      const second = level === 'high' ? 'likely hold' : 'may hold';
      expect(lines).toContain(`I am writing to ask about personal data that ${company} ${third} about me.`);
      expect(lines).toContain(`From emails that ${company} sent to this address, I think you ${second} ${holds}.`);
      for (const [what, re] of GRAMMAR_ERRORS) expect(body, what).not.toMatch(re);
    },
  );

  it('describes an account or purchase record for welcome, receipt and transactional mail', () => {
    expect(renderDraft({ ...input, signals: ['receipt'] }).body).toContain('an account or purchase record');
  });

  it.each([
    ['unverified', renderDraft(input)],
    ['verified', renderDraft(input, verified)],
  ])('passes the banned-word lint and contains no legal-demand language (%s)', (_label, draft) => {
    const text = `${draft.subject}\n${draft.body}`;
    expect(text).not.toMatch(BANNED_WORDS);
    for (const [label, re] of LEGAL_DEMAND_PHRASES) expect(text, label).not.toMatch(re);
    expect(text).not.toContain('!');
    expect(text).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  describe('the statute wording is gated by one flag', () => {
    it('shows one [OPEN] paragraph, and no section number or date anywhere else, while unverified', () => {
      expect(STATUTE_CITATION.verified).toBe(false);
      const lines = d.body.split('\n');
      const marker = lines.filter((l) => l.startsWith('[OPEN'));
      expect(marker).toHaveLength(1);
      expect(marker[0]).toContain('statute citation and commencement date pending verification');
      expect(marker[0]).toContain('Section 12(3)');
      expect(marker[0]).toContain('Section 11(1)');
      const rest = lines.filter((l) => !l.startsWith('[OPEN')).join('\n');
      expect(rest).not.toMatch(/Section \d|2027|Digital Personal Data|\bAct\b/);
      expect(findSafetyIssues(d.body)).toEqual(['open_placeholder']);
    });

    it('uses the verified sentences, and no marker, once the flag is set', () => {
      const v = renderDraft(input, verified);
      expect(v.body).toContain('Section 12(3) of the Digital Personal Data Protection Act, 2023');
      expect(v.body).toContain('Section 11(1) of the Act');
      expect(v.body).toContain('notified to come into force in May 2027, so I am making this as a request now');
      expect(v.body).not.toContain('[OPEN');
      expect(findSafetyIssues(v.subject, v.body)).toEqual([]);
    });

    it('states the commencement as a reason this is a request, not as a duty on the company', () => {
      const v = renderDraft(input, verified);
      const sentence = v.body.split('\n').find((l) => l.includes('May 2027')) ?? '';
      expect(sentence).toMatch(/so I am making this as a request now/);
      expect(sentence).not.toMatch(/\b(must|required|obliged)\b/i);
    });

    it('gates the date with the citation: a citation set verified is the only way either appears', () => {
      const partial = renderDraft(input, { ...STATUTE_CITATION, verified: false, erasureLine: 'Section 12(3) is cited here', commencementLine: 'In May 2027 it starts' });
      expect(partial.body).not.toContain('Section 12(3) is cited here');
      expect(partial.body).not.toContain('In May 2027 it starts');
    });
  });

  it('changes only the closing line for a web form, and stays free of legal-demand language', () => {
    const email = renderDraft(input, verified);
    const form = renderDraft({ ...input, channel: 'web_form' }, verified);
    expect(form.body).toContain('I am submitting this through your web form. Please reply to the email address above.');
    expect(form.body).not.toContain('I am sending this from the email address above');
    expect(form.body.replace('I am submitting this through your web form. Please reply to the email address above.', '')).toBe(
      email.body.replace('I am sending this from the email address above. Please reply to it.', ''),
    );
    for (const [label, re] of LEGAL_DEMAND_PHRASES) expect(form.body, label).not.toMatch(re);
  });

  it('never carries an ID number', () => {
    expect(findSafetyIssues(d.subject, d.body).filter((f) => f !== 'open_placeholder')).toEqual([]);
  });

  it('keeps line breaks and control characters out of the name, email and company', () => {
    const odd = renderDraft({ userName: 'Asha\r\nBcc: x@example.test', userEmail: 'a@example.test\n', companyName: 'Shop\u0000 Co', signals: [] });
    expect(odd.body).toContain('Name: Asha Bcc: x@example.test');
    expect(odd.body.includes('\u0000')).toBe(false);
  });
});

describe('hashDraft', () => {
  const base = { to: 'privacy@example.com', subject: 'S', body: 'Line one\nLine two' };

  it('is a sha256 hex string and stable', () => {
    expect(isDraftHash(hashDraft(base))).toBe(true);
    expect(hashDraft(base)).toBe(hashDraft({ ...base }));
  });

  it('changes when any of recipient, subject or body changes', () => {
    const h = hashDraft(base);
    expect(hashDraft({ ...base, to: 'other@example.com' })).not.toBe(h);
    expect(hashDraft({ ...base, subject: 'S2' })).not.toBe(h);
    expect(hashDraft({ ...base, body: `${base.body} ` })).not.toBe(h);
  });

  it('ignores the line-ending style, so a browser CRLF cannot change it', () => {
    expect(hashDraft({ ...base, body: 'Line one\r\nLine two' })).toBe(hashDraft(base));
  });

  it('does not let fields run together', () => {
    expect(hashDraft({ to: 'a', subject: 'bc', body: 'd' })).not.toBe(hashDraft({ to: 'ab', subject: 'c', body: 'd' }));
  });
});
