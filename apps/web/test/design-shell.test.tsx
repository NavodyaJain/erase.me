// The app frame as the boards draw it (stage D, audit group G1; differences kept on purpose are in ADR 0016).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { AppShell } from '@/components/AppShell';
import { OverviewScreen } from '@/components/OverviewScreen';
import { RequestsList } from '@/components/RequestsList';
import { YourDataScreen } from '@/components/YourDataScreen';
import { copy } from '@/copy/en';
import { nav, resetNav } from './navigation';
import { problem, renderApp } from './helpers';

const deletion = (status: 'active' | 'deleting') => ({
  body: {
    status,
    requestedAt: status === 'active' ? null : '2026-11-29T00:00:00.000Z',
    deleteAfter: status === 'active' ? null : '2026-12-06T00:00:00.000Z',
    canUndo: status !== 'active',
    googleAccess: { notRevoked: 0 },
  },
});

describe('the app frame', () => {
  it('has no app bar and no sign-out button: signing out lives on "Your data"', () => {
    resetNav('/overview');
    const { container } = renderApp(<AppShell>content</AppShell>);
    expect(container.querySelector('header')).toBeNull();
    expect(screen.queryByRole('button', { name: copy.common.signOut })).toBeNull();
  });

  it('draws an icon beside every navigation label, hidden from screen readers', () => {
    resetNav('/overview');
    renderApp(<AppShell>content</AppShell>);
    const links = within(screen.getByRole('navigation', { name: copy.nav.main }))
      .getAllByRole('link')
      .filter((a) => a.classList.contains('app-nav-link'));
    expect(links.map((a) => a.querySelector('.nav-label')?.textContent)).toEqual([copy.nav.overview, copy.nav.money, copy.nav.exposure, copy.nav.requests, copy.nav.aliases, copy.nav.registry]);
    const shapes = links.map((a) => {
      const svg = a.querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      return svg?.innerHTML;
    });
    expect(new Set(shapes).size).toBe(6);
  });

  it('shows the brand in the side bar, linking home', () => {
    resetNav('/requests');
    renderApp(<AppShell>content</AppShell>);
    const brand = screen.getByRole('link', { name: copy.brand.name });
    expect(brand.getAttribute('href')).toBe('/overview');
    expect(brand.querySelector('.brand-mark')).not.toBeNull();
  });
});

describe('signing out from "Your data"', () => {
  it.each([
    ['active', { 'GET /v1/me/deletion': deletion('active') }],
    ['while deletion is pending', { 'GET /v1/me/deletion': deletion('deleting') }],
    ['when its details cannot be read', { 'GET /v1/me/deletion': problem(503, 'not_ready') }],
    ['while it loads', { 'GET /v1/me/deletion': () => new Promise<never>(() => undefined) }],
  ])('is offered in the page header: %s', (_name, routes) => {
    renderApp(<YourDataScreen />, routes as Parameters<typeof renderApp>[1]);
    expect(screen.getByRole('button', { name: copy.common.signOut }).closest('.page-head')).not.toBeNull();
  });

  it('signs out through the API, then returns to the sign-in screen', async () => {
    resetNav('/your-data');
    const { api } = renderApp(<YourDataScreen />, { 'GET /v1/me/deletion': deletion('active'), 'POST /v1/auth/logout': { status: 204 } });
    await userEvent.click(screen.getByRole('button', { name: copy.common.signOut }));
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith('/'));
    expect(api.calls('POST /v1/auth/logout')).toHaveLength(1);
  });
});

describe('page headers', () => {
  it('the overview starts, on a phone, with the brand and a link to the inboxes that says how many there are', async () => {
    const inbox = { id: 'inb_1', email: 'asha@example.com', status: 'connected', lastScanAt: null, connectedAt: '2026-11-01T00:00:00.000Z' };
    renderApp(<OverviewScreen />, { 'GET /v1/inboxes': { body: { inboxes: [inbox] } } });
    const pill = await screen.findByRole('link', { name: '1 inbox' });
    expect(pill.getAttribute('href')).toBe('/connect');
    expect(pill.closest('.phone-brand-row')?.querySelector('.brand-mark')).not.toBeNull();
  });

  it('"Review and send" sits in the header with the page title', async () => {
    const drafted = {
      id: 'req_1',
      status: 'drafted',
      channel: 'email',
      createdAt: '2026-11-20T00:00:00.000Z',
      sentAt: null,
      dueAt: null,
      company: { id: 'ucm_1', name: 'Sample Shop' },
      followup: { state: 'none', canCreate: false },
      replies: { count: 0, automaticCount: 0 },
    };
    renderApp(<RequestsList />, { 'GET /v1/requests': { body: { requests: [drafted] } } });
    const link = await screen.findByRole('link', { name: copy.overview.reviewDrafts(1) });
    expect(link.closest('.page-head-actions')).not.toBeNull();
    expect(link.closest('.page-head')?.querySelector('h1')?.textContent).toBe(copy.requests.title);
  });
});

// ---------- the brand mark: a cobalt tile with one white bar, as on the boards (ADR 0014) ----------

const asset = (name: string) => readFileSync(path.resolve(__dirname, '../../../packages/ui/assets/brand', name));

/** Reads pixels of an 8-bit, non-interlaced PNG. */
function pixels(png: Buffer) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 4;
  const data: Buffer[] = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const chunk = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      channels = chunk[9] === 6 ? 4 : 3;
    }
    if (type === 'IDAT') data.push(chunk);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[y * stride + x - channels]! : 0;
      const b = y ? out[(y - 1) * stride + x]! : 0;
      const c = y && x >= channels ? out[(y - 1) * stride + x - channels]! : 0;
      const q = a + b - c;
      const paeth = Math.abs(q - a) <= Math.abs(q - b) && Math.abs(q - a) <= Math.abs(q - c) ? a : Math.abs(q - b) <= Math.abs(q - c) ? b : c;
      const predicted = filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth : 0;
      out[y * stride + x] = (raw[y * (stride + 1) + 1 + x]! + predicted) & 255;
    }
  }
  /** The [r, g, b] at a position given as fractions of the width and height. */
  const at = (fx: number, fy: number): number[] => {
    const start = (Math.floor(fy * height) * width + Math.floor(fx * width)) * channels;
    return [...out.subarray(start, start + 3)];
  };
  return { width, height, at };
}

describe('the brand mark', () => {
  it.each(['logo-mark.svg', 'favicon.svg', 'icon-maskable.svg', 'logo-wordmark-light.svg', 'logo-wordmark-dark.svg'])('%s is a tile with one white bar', (name) => {
    const rects = asset(name).toString('utf8').match(/<rect[^>]*>/g) ?? [];
    expect(rects).toHaveLength(2);
    expect(rects[0]).toContain('#2F55F4');
    expect(rects[1]).toContain('x="24" y="42" width="48" height="12"');
  });

  it.each([
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-512.png', 512],
    ['apple-touch-icon.png', 180],
    ['favicon-32.png', 32],
    ['favicon-16.png', 16],
  ])('%s is rendered from it at %ipx', (name, size) => {
    const png = pixels(asset(name));
    expect([png.width, png.height]).toEqual([size, size]);
    const blue = [47, 85, 244];
    expect(png.at(0.5, 0.5)).toEqual([255, 255, 255]); // the bar
    expect(png.at(0.5, 0.25)).toEqual(blue); // nothing above it
    expect(png.at(0.5, 0.75)).toEqual(blue); // nothing below it
  });

  it('favicon.ico holds the 16 and 32 pixel renders', () => {
    const ico = asset('favicon.ico');
    expect([ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([1, 2]);
    expect([ico[6], ico[22]]).toEqual([16, 32]);
  });
});

describe('every screen uses the shared header', () => {
  it('no component builds a title bar of its own', () => {
    const dir = path.resolve(__dirname, '../src/components');
    const own = readdirSync(dir).filter((f) => f !== 'PageHead.tsx' && readFileSync(path.join(dir, f), 'utf8').includes('className="page-head"'));
    expect(own).toEqual([]);
  });
});
