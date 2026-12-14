import { describe, expect, it } from 'vitest';
import { base32Decode, base32Encode, hotp, matchTotp, newTotpSecret, otpauthUri, totpAt, totpStep } from './totp.js';

// RFC 6238 appendix B: the SHA1 seed is the ASCII string "12345678901234567890". Its codes are 8 digits; the last
// six digits are what a 6-digit authenticator shows for the same step.
const RFC_SEED = Buffer.from('12345678901234567890');
const RFC_SECRET = base32Encode(RFC_SEED);

describe('TOTP (RFC 6238)', () => {
  it('matches the RFC test vectors (last six digits)', () => {
    const vectors: Array<[number, string]> = [
      [59, '94287082'],
      [1111111109, '07081804'],
      [1111111111, '14050471'],
      [1234567890, '89005924'],
      [2000000000, '69279037'],
    ];
    for (const [sec, eight] of vectors) expect(totpAt(RFC_SECRET, sec * 1000), String(sec)).toBe(eight.slice(2));
  });

  it('matches the RFC 4226 HOTP vectors', () => {
    expect(hotp(RFC_SEED, 0)).toBe('755224');
    expect(hotp(RFC_SEED, 9)).toBe('520489');
  });

  it('round-trips base32', () => {
    const bytes = Buffer.from([0, 1, 2, 250, 251, 252, 253, 254, 255, 7]);
    expect(base32Decode(base32Encode(bytes))).toEqual(bytes);
    expect(base32Decode('gezd gnbv')).toEqual(Buffer.from('12345'));
    expect(() => base32Decode('not!base32')).toThrow();
  });

  it('makes 160-bit secrets', () => {
    const s = newTotpSecret();
    expect(s).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Decode(s)).toHaveLength(20);
    expect(newTotpSecret()).not.toBe(s);
  });

  it('accepts one step either side and nothing further', () => {
    const now = 1_765_000_000_000;
    const secret = newTotpSecret();
    const step = totpStep(now);
    expect(matchTotp(secret, totpAt(secret, now), now, null)).toBe(step);
    expect(matchTotp(secret, totpAt(secret, now - 30_000), now, null)).toBe(step - 1);
    expect(matchTotp(secret, totpAt(secret, now + 30_000), now, null)).toBe(step + 1);
    expect(matchTotp(secret, totpAt(secret, now - 90_000), now, null)).toBeUndefined();
  });

  it('refuses a code that was already used, or an older one', () => {
    const now = 1_765_000_000_000;
    const secret = newTotpSecret();
    const step = totpStep(now);
    const code = totpAt(secret, now);
    expect(matchTotp(secret, code, now, step)).toBeUndefined();
    expect(matchTotp(secret, totpAt(secret, now - 30_000), now, step)).toBeUndefined();
    expect(matchTotp(secret, totpAt(secret, now + 30_000), now, step)).toBe(step + 1);
  });

  it('refuses anything that is not six digits', () => {
    const secret = newTotpSecret();
    for (const bad of ['', '12345', '1234567', 'abcdef', ' 123456']) expect(matchTotp(secret, bad, Date.now(), null)).toBeUndefined();
  });

  it('builds an otpauth link an authenticator app reads', () => {
    const raw = otpauthUri('JBSWY3DPEHPK3PXP', 'owner@example.com');
    expect(raw.startsWith('otpauth://totp/Erase.me%20admin%3Aowner%40example.com?')).toBe(true);
    const uri = new URL(raw);
    expect(uri.searchParams.get('secret')).toBe('JBSWY3DPEHPK3PXP');
    expect(uri.searchParams.get('issuer')).toBe('Erase.me admin');
  });
});
