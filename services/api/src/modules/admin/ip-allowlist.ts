import { BlockList, isIP } from 'node:net';

/**
 * The admin IP allowlist in the API (TRD 8.1; the edge copy is set up with staging, roadmap 2A.5).
 * Entries are addresses or CIDR ranges, IPv4 or IPv6, separated by commas. An empty list allows only this machine
 * (loopback), so a forgotten setting fails closed. Staging and production must set it (config/env.ts).
 */
export interface IpAllowlist {
  allows(ip: string): boolean;
  /** True when no entries were given and only loopback is allowed. */
  readonly loopbackOnly: boolean;
}

const LOOPBACK = ['127.0.0.0/8', '::1/128'];

export class IpAllowlistError extends Error {
  constructor(readonly entry: string) {
    super('not an IP address or CIDR range');
    this.name = 'IpAllowlistError';
  }
}

/** The entries, trimmed. Empty entries are dropped. */
export const splitIpAllowlist = (raw: string): string[] =>
  raw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e !== '');

function add(list: BlockList, entry: string): void {
  const [addr = '', prefixText, extra] = entry.split('/');
  const family = isIP(addr);
  if (family === 0 || extra !== undefined) throw new IpAllowlistError(entry);
  const type = family === 4 ? 'ipv4' : 'ipv6';
  if (prefixText === undefined) {
    list.addAddress(addr, type);
    return;
  }
  const max = family === 4 ? 32 : 128;
  if (!/^\d{1,3}$/.test(prefixText) || Number(prefixText) > max) throw new IpAllowlistError(entry);
  list.addSubnet(addr, Number(prefixText), type);
}

/** An IPv4 address the socket reports in IPv6 form (`::ffff:203.0.113.7`) is checked as IPv4. */
function normalise(ip: string): { addr: string; type: 'ipv4' | 'ipv6' } | undefined {
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  const addr = mapped ? (mapped[1] as string) : ip;
  const family = isIP(addr);
  if (family === 0) return undefined;
  return { addr, type: family === 4 ? 'ipv4' : 'ipv6' };
}

/** Throws IpAllowlistError naming the first entry that is not an address or range. */
export function parseIpAllowlist(raw: string): IpAllowlist {
  const entries = splitIpAllowlist(raw);
  const list = new BlockList();
  for (const e of entries.length ? entries : LOOPBACK) add(list, e);
  return {
    loopbackOnly: entries.length === 0,
    allows(ip: string): boolean {
      const n = normalise(ip);
      return n !== undefined && list.check(n.addr, n.type);
    },
  };
}
