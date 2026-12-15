import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP } from 'node:net';

/**
 * Fetching a company's public pages for contact discovery (ROADMAP 3A.2, TRD 8.5). The domains come from people's
 * inboxes, so every fetch is held to these rules:
 * - https only, and only on the company's own domain or its subdomains, redirects included;
 * - public IP addresses only, checked after DNS for the first request and after each redirect;
 * - no cookies or credentials are sent, and none are kept;
 * - size, time and redirect limits.
 * Robots rules are checked by the caller (robots.ts) before a page is asked for. Page text is data, never instructions.
 */

const BLOCKED = new BlockList();
for (const [net, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  BLOCKED.addSubnet(net, bits, 'ipv4');
}
for (const [net, bits] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  BLOCKED.addSubnet(net, bits, 'ipv6');
}

/** True for an address on the public internet. Private, loopback, link-local, documentation and similar ranges are not. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return false;
  if (family === 6) {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) return isPublicAddress(mapped[1] as string);
    return !BLOCKED.check(address, 'ipv6');
  }
  return !BLOCKED.check(address, 'ipv4');
}

/** The host is the company's domain or one of its subdomains. An IP address never is. */
export function isOnDomain(host: string, domain: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '');
  const d = domain.toLowerCase();
  if (isIP(h.replace(/^\[|\]$/g, '')) !== 0) return false;
  return h === d || h.endsWith(`.${d}`);
}

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;
export type Resolver = (hostname: string) => Promise<LookupAddress[]>;

const systemResolver: Resolver = (hostname) =>
  new Promise((resolve, reject) => dnsLookup(hostname, { all: true }, (err, addresses) => (err ? reject(err) : resolve(addresses))));

/**
 * A `lookup` for the HTTP request that refuses the connection unless every address the name resolves to is public. The
 * check runs as the socket connects, so a name cannot resolve to a public address for a check and a private one after.
 */
export function publicOnlyLookup(resolve: Resolver = systemResolver) {
  return (hostname: string, options: { all?: boolean }, callback: LookupCallback): void => {
    resolve(hostname).then(
      (addresses) => {
        if (addresses.length === 0 || addresses.some((a) => !isPublicAddress(a.address))) {
          const err: NodeJS.ErrnoException = new Error('not a public address');
          err.code = 'ENOT_PUBLIC';
          callback(err, '');
          return;
        }
        if (options.all) callback(null, addresses);
        else callback(null, (addresses[0] as LookupAddress).address, (addresses[0] as LookupAddress).family);
      },
      (err: NodeJS.ErrnoException) => callback(err, ''),
    );
  };
}

export interface RawResponse {
  status: number;
  location: string | undefined;
  contentType: string;
  body: AsyncIterable<Uint8Array>;
  /** Stops reading and closes the connection. */
  close(): void;
}

/** One GET with no redirect handling. Injected in tests. */
export type Transport = (url: URL, opts: { timeoutMs: number }) => Promise<RawResponse>;

export const USER_AGENT = 'EraseMe-ContactFinder/1.0';

/** The real transport: node's https with the public-only lookup, no agent reuse, no cookies and no credentials. */
export function httpsTransport(resolve?: Resolver): Transport {
  const lookup = publicOnlyLookup(resolve);
  return (url, { timeoutMs }) =>
    new Promise((resolvePromise, reject) => {
      const req = httpsRequest(
        url,
        {
          method: 'GET',
          agent: false,
          lookup: lookup as never,
          timeout: timeoutMs,
          headers: { 'user-agent': USER_AGENT, accept: 'text/html,text/plain;q=0.9', 'accept-encoding': 'identity' },
        },
        (res) => {
          const location = res.headers.location;
          resolvePromise({
            status: res.statusCode ?? 0,
            location: typeof location === 'string' ? location : undefined,
            contentType: String(res.headers['content-type'] ?? ''),
            body: res,
            close: () => res.destroy(),
          });
        },
      );
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      req.end();
    });
}

export type FetchOutcome =
  | { ok: true; url: string; status: number; contentType: string; text: string }
  | { ok: false; reason: 'not_https' | 'off_domain' | 'too_many_redirects' | 'too_large' | 'not_text' | 'http_error' | 'network'; status?: number };

export interface FetchLimits {
  maxBytes: number;
  timeoutMs: number;
  maxRedirects: number;
}

export const DEFAULT_LIMITS: FetchLimits = { maxBytes: 512 * 1024, timeoutMs: 10_000, maxRedirects: 3 };

export interface PageFetcher {
  /** GETs `url`, following redirects only while they stay on `domain`. Never throws. */
  get(url: string, domain: string): Promise<FetchOutcome>;
}

export function createSafeFetcher(transport: Transport = httpsTransport(), limits: FetchLimits = DEFAULT_LIMITS): PageFetcher {
  return {
    async get(start, domain) {
      let url: URL;
      try {
        url = new URL(start);
      } catch {
        return { ok: false, reason: 'not_https' };
      }
      for (let hop = 0; ; hop++) {
        if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return { ok: false, reason: 'not_https' };
        if (!isOnDomain(url.hostname, domain)) return { ok: false, reason: 'off_domain' };
        let res: RawResponse;
        try {
          res = await transport(url, { timeoutMs: limits.timeoutMs });
        } catch {
          return { ok: false, reason: 'network' };
        }
        if (res.status >= 300 && res.status < 400 && res.location) {
          res.close();
          if (hop >= limits.maxRedirects) return { ok: false, reason: 'too_many_redirects' };
          try {
            url = new URL(res.location, url);
          } catch {
            return { ok: false, reason: 'not_https' };
          }
          continue;
        }
        if (res.status < 200 || res.status >= 300) {
          res.close();
          return { ok: false, reason: 'http_error', status: res.status };
        }
        if (!/^text\/(html|plain)\b/i.test(res.contentType)) {
          res.close();
          return { ok: false, reason: 'not_text', status: res.status };
        }
        const chunks: Buffer[] = [];
        let size = 0;
        try {
          for await (const chunk of res.body) {
            size += chunk.byteLength;
            if (size > limits.maxBytes) {
              res.close();
              return { ok: false, reason: 'too_large', status: res.status };
            }
            chunks.push(Buffer.from(chunk));
          }
        } catch {
          return { ok: false, reason: 'network' };
        }
        return { ok: true, url: url.toString(), status: res.status, contentType: res.contentType, text: Buffer.concat(chunks).toString('utf8') };
      }
    },
  };
}
