import { describe, expect, it } from 'vitest';
import { IpAllowlistError, parseIpAllowlist } from './ip-allowlist.js';

describe('admin IP allowlist', () => {
  it('allows only loopback when empty', () => {
    const list = parseIpAllowlist('');
    expect(list.loopbackOnly).toBe(true);
    expect(list.allows('127.0.0.1')).toBe(true);
    expect(list.allows('::1')).toBe(true);
    expect(list.allows('::ffff:127.0.0.1')).toBe(true);
    expect(list.allows('203.0.113.7')).toBe(false);
  });

  it('takes addresses and ranges, IPv4 and IPv6', () => {
    const list = parseIpAllowlist(' 203.0.113.0/24, 198.51.100.7 ,2001:db8::/32,,');
    expect(list.loopbackOnly).toBe(false);
    expect(list.allows('203.0.113.200')).toBe(true);
    expect(list.allows('203.0.114.1')).toBe(false);
    expect(list.allows('198.51.100.7')).toBe(true);
    expect(list.allows('198.51.100.8')).toBe(false);
    expect(list.allows('2001:db8:1::5')).toBe(true);
    expect(list.allows('2001:db9::5')).toBe(false);
    expect(list.allows('::ffff:203.0.113.9')).toBe(true);
  });

  it('does not add loopback once entries are given', () => {
    expect(parseIpAllowlist('203.0.113.0/24').allows('127.0.0.1')).toBe(false);
  });

  it('refuses anything that cannot be checked', () => {
    const list = parseIpAllowlist('203.0.113.0/24');
    for (const ip of ['', 'unknown', '203.0.113', '203.0.113.1/32']) expect(list.allows(ip), ip).toBe(false);
  });

  it('names the first bad entry', () => {
    for (const bad of ['example.com', '203.0.113.0/33', '2001:db8::/129', '203.0.113.0/24/1', '10.0.0.0/x', '300.1.1.1']) {
      expect(() => parseIpAllowlist(`198.51.100.7, ${bad}`), bad).toThrow(IpAllowlistError);
    }
  });
});
