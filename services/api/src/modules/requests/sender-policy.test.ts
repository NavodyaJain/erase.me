import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../config/env.js';
import { FakeGmailSender, realSendPolicy, realSendRefusal, senderForAccount, type RequestSender, type SenderChoice } from './sender.js';

const base = { DATABASE_URL: 'postgres://u:p@h/x', REDIS_URL: 'redis://h', AI_SERVICE_URL: 'http://h' };
const real: RequestSender = { mode: 'real', send: () => Promise.reject(new Error('must not be called')) };
const ready: SenderChoice = { kind: 'ready', sender: real };
const gates = { citationVerified: true, followupWordingSignedOff: true };
const policyFor = (extra: Record<string, string>, g = gates) => realSendPolicy(loadEnv({ ...base, ALLOW_REAL_SEND: 'true', ...extra }), g);

describe('who may send for real', () => {
  it('nobody by default: an empty allowlist refuses every account', () => {
    const p = policyFor({});
    expect(p.allows('owner@example.test')).toBe(false);
    expect(realSendRefusal(p, 'owner@example.test')).toMatch(/limited to the owner/);
  });

  it('an account on the allowlist, with both wording gates true, gets the real sender (case does not matter)', () => {
    const p = policyFor({ REAL_SEND_ALLOWLIST: 'Owner@Example.test' });
    expect(realSendRefusal(p, 'owner@example.test')).toBeNull();
    expect(senderForAccount(ready, p, 'OWNER@example.test')).toBe(ready);
  });

  it('another account gets the fake sender in development and test, and is refused elsewhere', () => {
    const dev = policyFor({ REAL_SEND_ALLOWLIST: 'owner@example.test', NODE_ENV: 'development' });
    const fake = senderForAccount(ready, dev, 'someone@example.test');
    expect(fake.kind === 'ready' && fake.sender).toBeInstanceOf(FakeGmailSender);
    const prod = policyFor({
      REAL_SEND_ALLOWLIST: 'owner@example.test',
      NODE_ENV: 'production',
      TOKEN_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
      AI_SERVICE_TOKEN: 'a-long-enough-token',
      WEB_ORIGIN: 'https://erase.example',
      API_PUBLIC_URL: 'https://api.erase.example',
    });
    expect(senderForAccount(ready, prod, 'someone@example.test')).toMatchObject({ kind: 'unavailable', code: 'real_send_blocked' });
  });

  it('stays off for the owner too until the statute citation is verified and the follow-up wording is signed off', () => {
    const list = { REAL_SEND_ALLOWLIST: 'owner@example.test' };
    expect(realSendRefusal(policyFor(list, { citationVerified: false, followupWordingSignedOff: true }), 'owner@example.test')).toMatch(/statute citation/);
    expect(realSendRefusal(policyFor(list, { citationVerified: true, followupWordingSignedOff: false }), 'owner@example.test')).toMatch(/follow-up wording/);
    const refused = senderForAccount(ready, policyFor(list, { citationVerified: true, followupWordingSignedOff: false }), 'owner@example.test');
    expect(refused.kind === 'ready' && refused.sender.mode).toBe('fake');
  });

  it('leaves the fake sender and an unavailable choice alone', () => {
    const p = policyFor({ REAL_SEND_ALLOWLIST: 'owner@example.test' });
    const fake: SenderChoice = { kind: 'ready', sender: new FakeGmailSender() };
    expect(senderForAccount(fake, p, 'someone@example.test')).toBe(fake);
    const off: SenderChoice = { kind: 'unavailable', code: 'send_disabled', detail: 'off' };
    expect(senderForAccount(off, p, 'owner@example.test')).toBe(off);
  });

  it('keeps the shipped wording gates true, and real sending off by default in code', async () => {
    const { STATUTE_CITATION } = await import('./draft-citation.js');
    const { FOLLOWUP_WORDING } = await import('./followup-template.js');
    expect(STATUTE_CITATION.verified).toBe(true);
    expect(FOLLOWUP_WORDING.signedOff).toBe(true);
    expect(loadEnv(base).ALLOW_REAL_SEND).toBe(false);
  });
});
