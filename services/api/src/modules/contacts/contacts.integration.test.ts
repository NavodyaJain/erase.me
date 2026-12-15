import { drizzle } from 'drizzle-orm/node-postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, seedUser, type TestDb } from '../../../test/db-helper.js';
import { newId } from '../../common/ids.js';
import type { Db } from '../../db/client.js';
import * as schema from '../../db/schema/index.js';
import type { AdminContext } from '../admin/admin-auth.service.js';
import { createAuditRepository } from '../audit/audit.repository.js';
import { createContactsRepository } from './contacts.repository.js';
import { ContactsService, DISCOVERY_PATHS } from './contacts.service.js';
import type { FetchOutcome, PageFetcher } from './safe-fetch.js';

/** The demand queue (ROADMAP 3A.1) and rule-based discovery (3A.2), against a real database. */

let t: TestDb;
let db: Db;
const NOW = new Date('2026-12-15T06:00:00Z');

beforeAll(async () => {
  t = await createTestDb();
  db = drizzle(t.app, { schema }) as unknown as Db;
});
afterAll(async () => {
  await t.drop();
});

const company = async (domain: string, o: { fictional?: boolean; verified?: boolean } = {}) => {
  const id = newId('company');
  await t.owner.query(
    `INSERT INTO companies (id, slug, name, domains, is_fictional, grievance_status, grievance_channel, grievance_email, grievance_source, grievance_verified_on)
     VALUES ($1, $2, $3, ARRAY[$4], $5, $6, 'email', $7, $8, $9)`,
    [
      id,
      `c-${id.slice(-8).toLowerCase()}`,
      `Co ${domain}`,
      domain,
      o.fictional ?? false,
      o.verified ? 'verified' : 'unknown',
      o.verified ? `privacy@${domain}` : null,
      o.verified ? `https://${domain}/privacy` : null,
      o.verified ? '2026-12-01' : null,
    ],
  );
  return id;
};

/** Gives `n` new people the company. */
const holders = async (companyId: string, n: number, status: 'active' | 'not_mine' = 'active') => {
  for (let i = 0; i < n; i++) {
    const s = await seedUser(t.owner, `h${i}`);
    await t.owner.query(
      `INSERT INTO user_companies (id, user_id, company_id, inbox_id, first_seen, last_seen, signal_types, status)
       VALUES ($1, $2, $3, $4, now(), now(), ARRAY['welcome'], $5)`,
      [newId('userCompany'), s.userId, companyId, s.inboxId, status],
    );
  }
};

const service = (o: { fetcher?: PageFetcher; exclude?: string[] } = {}) => {
  const slept: number[] = [];
  const svc = new ContactsService({
    repo: createContactsRepository(db),
    audit: createAuditRepository(db),
    excludeEntries: o.exclude ?? [],
    now: () => NOW,
    ...(o.fetcher ? { fetcher: o.fetcher } : {}),
    discovery: { perRun: 10, recheckDays: 30, delayMs: 1000 },
    sleep: async (ms) => void slept.push(ms),
  });
  return { svc, slept };
};

const demand = async () => Object.fromEntries((await t.owner.query<{ domain: string; holder_count: number }>('SELECT domain, holder_count FROM contact_demand')).rows.map((r) => [r.domain, r.holder_count]));

const ctx = (role: 'owner' | 'operator' = 'operator') => ({ admin: { id: 'adm_test', role } }) as unknown as AdminContext;
const meta = { ip: '203.0.113.9', requestId: 'req-1' };

describe('the demand queue', () => {
  it('counts people per company with no verified contact, and skips what it must', async () => {
    const big = await company('bigshop.in');
    const small = await company('smallshop.in');
    const verified = await company('verified.in', { verified: true });
    const fictional = await company('fictional.example', { fictional: true });
    const gmail = await company('gmail.com');
    const delivery = await company('sendgrid.net');
    const excluded = await company('skipme.in');
    await holders(big, 6);
    await holders(big, 2, 'not_mine');
    await holders(small, 2);
    await holders(verified, 3);
    await holders(fictional, 3);
    await holders(gmail, 3);
    await holders(delivery, 3);
    await holders(excluded, 3);

    const out = await service({ exclude: ['skipme.in'] }).svc.refreshDemand();
    // example.test is everyone's own address domain here, so it would be skipped too if a company had it.
    expect(await demand()).toEqual({ 'bigshop.in': 6, 'smallshop.in': 2 });
    expect(out).toEqual({ domains: 2, skipped: 3 });
  });

  it('sets a domain that no longer has holders to 0, and never deletes it', async () => {
    await t.owner.query(`UPDATE user_companies SET status = 'not_mine' WHERE company_id IN (SELECT id FROM companies WHERE domains[1] = 'smallshop.in')`);
    await service({ exclude: ['skipme.in'] }).svc.refreshDemand();
    expect(await demand()).toEqual({ 'bigshop.in': 6, 'smallshop.in': 0 });
  });

  it('skips a domain that is someone’s own address domain', async () => {
    const own = await company('example.test');
    await holders(own, 5);
    await service({ exclude: ['skipme.in'] }).svc.refreshDemand();
    expect(Object.keys(await demand())).not.toContain('example.test');
  });

  it('shows staff a domain only from 5 people, and counts the rest without naming them, audited', async () => {
    const tiny = await company('tiny.in');
    await holders(tiny, 1);
    await service({ exclude: ['skipme.in'] }).svc.refreshDemand();
    const view = await service().svc.demandView(ctx(), meta);
    expect(view.domains).toEqual([{ domain: 'bigshop.in', holders: 6 }]);
    expect(view.fewerThanFive).toBe(1);
    expect(view.refreshedAt).toBe(NOW.toISOString());
    expect(JSON.stringify(view)).not.toContain('tiny.in');
    const audit = await t.owner.query(`SELECT actor_id, action FROM audit_log WHERE action = 'admin.contacts.demand_viewed'`);
    expect(audit.rows).toEqual([{ actor_id: 'adm_test', action: 'admin.contacts.demand_viewed' }]);
  });
});

describe('discovery', () => {
  const html = (body: string): FetchOutcome => ({ ok: true, url: '', status: 200, contentType: 'text/html', text: body });
  const fake = (pages: Record<string, FetchOutcome>) => {
    const seen: string[] = [];
    const fetcher: PageFetcher = {
      async get(url, domain) {
        seen.push(url);
        expect(url.startsWith(`https://${domain}/`)).toBe(true);
        const p = pages[url] ?? { ok: false, reason: 'http_error', status: 404 };
        return p.ok ? { ...p, url } : p;
      },
    };
    return { fetcher, seen };
  };

  it('is off without a fetcher', async () => {
    const { svc } = service();
    expect(svc.discoveryEnabled).toBe(false);
    expect(await svc.discover()).toEqual({ domains: 0, pages: 0, found: 0, skipped: 0 });
  });

  it('reads robots, stops at the first page with a contact, and stores it as auto_found for review', async () => {
    const { fetcher, seen } = fake({
      'https://bigshop.in/robots.txt': html('User-agent: *\nDisallow: /privacy$\n'),
      'https://bigshop.in/privacy-policy': html('<h2>Grievance Officer</h2><p>Write to grievance@bigshop.in within 30 days.</p>'),
      'https://bigshop.in/privacy-notice': html('<p>dpo@bigshop.in</p>'),
      'https://tiny.in/robots.txt': { ok: false, reason: 'network' },
    });
    const { svc, slept } = service({ fetcher });
    const out = await svc.discover();
    expect(seen).toEqual(['https://bigshop.in/robots.txt', 'https://bigshop.in/privacy-policy', 'https://tiny.in/robots.txt']);
    expect(out).toEqual({ domains: 2, pages: 3, found: 1, skipped: 0 });
    expect(slept).toEqual([1000, 1000]);
    const rows = await t.owner.query(`SELECT cc.channel, cc.value, cc.status, cc.found_by, cc.source_url FROM company_contacts cc JOIN companies c ON c.id = cc.company_id WHERE c.domains[1] = 'bigshop.in'`);
    expect(rows.rows).toEqual([{ channel: 'email', value: 'grievance@bigshop.in', status: 'auto_found', found_by: 'discovery', source_url: 'https://bigshop.in/privacy-policy' }]);
    // A found contact changes nothing about the company's own contact: only a review verifies one.
    expect((await t.owner.query(`SELECT grievance_status, grievance_email FROM companies WHERE domains[1] = 'bigshop.in'`)).rows).toEqual([{ grievance_status: 'unknown', grievance_email: null }]);
  });

  it('does not look at a checked domain again until the recheck time, and shows staff what it found', async () => {
    const { fetcher, seen } = fake({});
    await service({ fetcher }).svc.discover();
    expect(seen).toEqual([]);
    const found = await service().svc.foundView(ctx('owner'), meta);
    expect(found.contacts).toEqual([expect.objectContaining({ value: 'grievance@bigshop.in', status: 'auto_found', company: expect.objectContaining({ domain: 'bigshop.in' }) })]);
    expect(JSON.stringify(found)).not.toMatch(/holders|count/);
  });

  it('allows every page when robots.txt is missing, and skips an excluded domain without a request', async () => {
    const shop = await company('noro.in');
    await holders(shop, 1);
    const skip = await company('later-excluded.in');
    await holders(skip, 1);
    await service({ exclude: ['skipme.in'] }).svc.refreshDemand();
    const { fetcher, seen } = fake({});
    const out = await service({ fetcher, exclude: ['later-excluded.in'] }).svc.discover();
    expect(seen).toEqual(['https://noro.in/robots.txt', ...DISCOVERY_PATHS.map((p) => `https://noro.in${p}`)]);
    expect(out.skipped).toBe(1);
    const checked = await t.owner.query(`SELECT domain FROM contact_demand WHERE discovery_checked_at IS NOT NULL ORDER BY domain`);
    expect(checked.rows.map((r) => r.domain)).toEqual(['bigshop.in', 'later-excluded.in', 'noro.in', 'tiny.in']);
  });
});
