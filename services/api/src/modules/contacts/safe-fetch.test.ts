import { describe, expect, it } from 'vitest';
import { createSafeFetcher, isOnDomain, isPublicAddress, publicOnlyLookup, type RawResponse, type Transport } from './safe-fetch.js';

/** TRD 8.5 fetch rules for contact discovery: https only, own domain only, public addresses only, limits. */

const page = (status: number, opts: { location?: string; type?: string; body?: string } = {}): RawResponse => ({
  status,
  location: opts.location,
  contentType: opts.type ?? 'text/html; charset=utf-8',
  body: (async function* () {
    yield Buffer.from(opts.body ?? '<p>hello</p>');
  })(),
  close: () => undefined,
});

const transportOf = (routes: Record<string, RawResponse>): Transport & { seen: string[] } => {
  const seen: string[] = [];
  const transport: Transport = async (url) => {
    seen.push(url.toString());
    const r = routes[url.toString()];
    if (!r) throw new Error('no route');
    return r;
  };
  return Object.assign(transport, { seen });
};

describe('isPublicAddress', () => {
  it.each(['10.1.2.3', '127.0.0.1', '169.254.169.254', '172.16.0.9', '192.168.1.1', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', 'not-an-ip'])(
    'refuses %s',
    (a) => expect(isPublicAddress(a)).toBe(false),
  );
  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111', '::ffff:8.8.8.8'])('allows %s', (a) => expect(isPublicAddress(a)).toBe(true));
});

describe('isOnDomain', () => {
  it('takes the domain and its subdomains only', () => {
    expect(isOnDomain('acme.example', 'acme.example')).toBe(true);
    expect(isOnDomain('www.acme.example', 'acme.example')).toBe(true);
    expect(isOnDomain('ACME.example.', 'acme.example')).toBe(true);
    expect(isOnDomain('evilacme.example', 'acme.example')).toBe(false);
    expect(isOnDomain('acme.example.evil.test', 'acme.example')).toBe(false);
    expect(isOnDomain('93.184.216.34', 'acme.example')).toBe(false);
    expect(isOnDomain('[::1]', 'acme.example')).toBe(false);
  });
});

describe('publicOnlyLookup', () => {
  const run = (addresses: string[], all = false) =>
    new Promise<{ err: NodeJS.ErrnoException | null; address: unknown }>((resolve) =>
      publicOnlyLookup(async () => addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 })))('acme.example', { all }, (err, address) =>
        resolve({ err, address }),
      ),
    );

  it('refuses a name with any private address, so a rebinding name cannot reach inside', async () => {
    expect((await run(['8.8.8.8', '10.0.0.5'])).err?.code).toBe('ENOT_PUBLIC');
    expect((await run([])).err?.code).toBe('ENOT_PUBLIC');
  });
  it('passes public addresses through', async () => {
    expect(await run(['8.8.8.8'])).toEqual({ err: null, address: '8.8.8.8' });
    expect((await run(['8.8.8.8', '1.1.1.1'], true)).address).toHaveLength(2);
  });
});

describe('createSafeFetcher', () => {
  it('fetches an html page on the domain', async () => {
    const f = createSafeFetcher(transportOf({ 'https://acme.example/privacy': page(200, { body: '<p>x</p>' }) }));
    expect(await f.get('https://acme.example/privacy', 'acme.example')).toEqual({ ok: true, url: 'https://acme.example/privacy', status: 200, contentType: 'text/html; charset=utf-8', text: '<p>x</p>' });
  });

  it('refuses http, credentials, other ports and other domains before any request', async () => {
    const t = transportOf({});
    const f = createSafeFetcher(t);
    expect(await f.get('http://acme.example/', 'acme.example')).toMatchObject({ ok: false, reason: 'not_https' });
    expect(await f.get('https://u:p@acme.example/', 'acme.example')).toMatchObject({ ok: false, reason: 'not_https' });
    expect(await f.get('https://acme.example:8443/', 'acme.example')).toMatchObject({ ok: false, reason: 'not_https' });
    expect(await f.get('https://other.example/', 'acme.example')).toMatchObject({ ok: false, reason: 'off_domain' });
    expect(t.seen).toEqual([]);
  });

  it('follows a redirect on the domain, and stops at one that leaves it or goes to http', async () => {
    const f = createSafeFetcher(
      transportOf({
        'https://acme.example/privacy': page(301, { location: '/legal/privacy' }),
        'https://acme.example/legal/privacy': page(200),
        'https://acme.example/out': page(302, { location: 'https://169.254.169.254/latest' }),
        'https://acme.example/down': page(302, { location: 'http://acme.example/x' }),
      }),
    );
    expect(await f.get('https://acme.example/privacy', 'acme.example')).toMatchObject({ ok: true, url: 'https://acme.example/legal/privacy' });
    expect(await f.get('https://acme.example/out', 'acme.example')).toMatchObject({ ok: false, reason: 'off_domain' });
    expect(await f.get('https://acme.example/down', 'acme.example')).toMatchObject({ ok: false, reason: 'not_https' });
  });

  it('stops after too many redirects', async () => {
    const f = createSafeFetcher(transportOf({ 'https://acme.example/a': page(302, { location: '/a' }) }), { maxBytes: 1000, timeoutMs: 1000, maxRedirects: 2 });
    expect(await f.get('https://acme.example/a', 'acme.example')).toMatchObject({ ok: false, reason: 'too_many_redirects' });
  });

  it('refuses a page that is too large, not text, or an error, and never throws', async () => {
    const f = createSafeFetcher(
      transportOf({
        'https://acme.example/big': page(200, { body: 'x'.repeat(2000) }),
        'https://acme.example/pdf': page(200, { type: 'application/pdf' }),
        'https://acme.example/gone': page(404),
      }),
      { maxBytes: 1000, timeoutMs: 1000, maxRedirects: 3 },
    );
    expect(await f.get('https://acme.example/big', 'acme.example')).toMatchObject({ ok: false, reason: 'too_large' });
    expect(await f.get('https://acme.example/pdf', 'acme.example')).toMatchObject({ ok: false, reason: 'not_text' });
    expect(await f.get('https://acme.example/gone', 'acme.example')).toMatchObject({ ok: false, reason: 'http_error', status: 404 });
    expect(await f.get('https://acme.example/none', 'acme.example')).toMatchObject({ ok: false, reason: 'network' });
    expect(await f.get('not a url', 'acme.example')).toMatchObject({ ok: false, reason: 'not_https' });
  });
});
