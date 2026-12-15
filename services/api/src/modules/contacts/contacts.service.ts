import type { AuditRepository } from '../audit/audit.repository.js';
import { DELIVERY_DOMAINS, ExcludeList, MAILBOX_PROVIDERS } from '../gmail/detection-rules.js';
import { registrableDomain } from '../gmail/signals.js';
import type { AdminCallMeta, AdminContext } from '../admin/admin-auth.service.js';
import { extractContacts } from './extract.js';
import { DOMAIN_FORMAT, type ContactsRepository } from './contacts.repository.js';
import { ALLOW_ALL, DISALLOW_ALL, parseRobots, type RobotsRules } from './robots.js';
import { USER_AGENT, type PageFetcher } from './safe-fetch.js';

/** Below this many people a domain is not shown by name or count (ADR 0013). */
export const SHOW_FROM = 5;
/** The pages discovery looks at on a company's own domain: privacy, grievance and rights pages, in this order. */
export const DISCOVERY_PATHS = ['/privacy', '/privacy-policy', '/privacy-notice', '/grievance', '/grievance-redressal', '/legal/privacy', '/data-protection'];

export interface DiscoverySettings {
  /** Domains looked at per run. */
  perRun: number;
  /** A domain is looked at again after this many days. */
  recheckDays: number;
  /** Pause between two requests, so no site sees more than one request a second from us. */
  delayMs: number;
}

export const DEFAULT_DISCOVERY: DiscoverySettings = { perRun: 10, recheckDays: 30, delayMs: 1000 };

export interface ContactsServiceDeps {
  repo: ContactsRepository;
  audit: AuditRepository;
  /** SCAN_EXCLUDE entries: never queued, never fetched. */
  excludeEntries: string[];
  now?: () => Date;
  /** Undefined: discovery is off (CONTACT_DISCOVERY_ENABLED is not "true"). */
  fetcher?: PageFetcher;
  discovery?: DiscoverySettings;
  sleep?: (ms: number) => Promise<void>;
  log?: { info: (o: object, msg: string) => void; warn: (o: object, msg: string) => void };
}

export interface DemandView {
  refreshedAt: string | null;
  domains: Array<{ domain: string; holders: number }>;
  /** Domains held by fewer than 5 people: counted here, but listed neither by name nor by number of people. */
  fewerThanFive: number;
}

export interface FoundContactView {
  id: string;
  company: { id: string; name: string; domain: string | null };
  channel: 'email' | 'web_form';
  value: string;
  sourceUrl: string;
  snippet: string;
  status: 'auto_found';
  foundBy: string;
  foundAt: string;
}

/**
 * Contacts intelligence (ADR 0013): the demand queue (ROADMAP 3A.1) and rule-based discovery (3A.2), and the admin views
 * of both. Domains and counts only; no person is ever referenced. A found contact is `auto_found` and is never used for
 * sending: only a review can verify it (3A.3).
 */
export class ContactsService {
  private readonly now: () => Date;
  private readonly settings: DiscoverySettings;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly log: NonNullable<ContactsServiceDeps['log']>;

  constructor(private readonly deps: ContactsServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.settings = deps.discovery ?? DEFAULT_DISCOVERY;
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.log = deps.log ?? { info: () => undefined, warn: () => undefined };
  }

  get discoveryEnabled(): boolean {
    return this.deps.fetcher !== undefined;
  }

  /**
   * Personal-looking and non-company domains: mailbox providers, email-delivery services, SCAN_EXCLUDE, and the domain of
   * anyone's own address on a custom domain. None is queued or fetched.
   */
  private async exclusions(): Promise<(domain: string) => boolean> {
    const own = await this.deps.repo.ownAddressDomains();
    const list = new ExcludeList(this.deps.excludeEntries, own.map((d) => `x@${d}`), registrableDomain);
    return (domain) => {
      const d = registrableDomain(domain) ?? domain;
      return MAILBOX_PROVIDERS.has(d) || DELIVERY_DOMAINS.has(d) || list.matchesDomain(d) || !DOMAIN_FORMAT.test(domain);
    };
  }

  /** The daily `contact-demand` job: recounts the queue. Logs counts only. */
  async refreshDemand(): Promise<{ domains: number; skipped: number }> {
    const excluded = await this.exclusions();
    const counts = await this.deps.repo.countDemand();
    const kept = counts.filter((c) => !excluded(c.domain));
    await this.deps.repo.writeDemand(kept, this.now());
    const out = { domains: kept.length, skipped: counts.length - kept.length };
    this.log.info(out, 'contact demand refreshed');
    return out;
  }

  /** The hourly `contact-discovery` job: looks at the most wanted domains not checked lately. Logs counts only. */
  async discover(): Promise<{ domains: number; pages: number; found: number; skipped: number }> {
    const out = { domains: 0, pages: 0, found: 0, skipped: 0 };
    const fetcher = this.deps.fetcher;
    if (!fetcher) return out;
    const now = this.now();
    const excluded = await this.exclusions();
    const due = await this.deps.repo.dueForDiscovery(new Date(now.getTime() - this.settings.recheckDays * 86_400_000), this.settings.perRun);
    let first = true;
    const pause = async () => {
      if (!first) await this.sleep(this.settings.delayMs);
      first = false;
    };
    for (const { domain, companyId } of due) {
      if (excluded(domain)) {
        out.skipped++;
        await this.deps.repo.markChecked(domain, this.now());
        continue;
      }
      out.domains++;
      await pause();
      const robots = await this.robots(fetcher, domain);
      out.pages++;
      for (const path of DISCOVERY_PATHS) {
        if (!robots.allows(path)) continue;
        await pause();
        const page = await fetcher.get(`https://${domain}${path}`, domain);
        out.pages++;
        if (!page.ok || !/html/i.test(page.contentType)) continue;
        const found = extractContacts(page.text, page.url, domain);
        out.found += await this.deps.repo.insertFound(companyId, page.url, found, this.now());
        if (found.length > 0) break;
      }
      await this.deps.repo.markChecked(domain, this.now());
    }
    this.log.info(out, 'contact discovery ran');
    return out;
  }

  /** No robots.txt (a 4xx answer) allows everything; one we cannot read (a 5xx, a timeout) allows nothing. */
  private async robots(fetcher: PageFetcher, domain: string): Promise<RobotsRules> {
    const res = await fetcher.get(`https://${domain}/robots.txt`, domain);
    if (res.ok) return parseRobots(res.text, USER_AGENT);
    if (res.reason === 'http_error' && res.status !== undefined && res.status >= 400 && res.status < 500) return ALLOW_ALL;
    return DISALLOW_ALL;
  }

  // ---- admin views (owner and operator) ----

  private async audited(ctx: AdminContext, meta: AdminCallMeta, action: string): Promise<void> {
    await this.deps.audit.record({ actorType: 'admin', actorId: ctx.admin.id, role: ctx.admin.role, action, ip: meta.ip, requestId: meta.requestId });
  }

  /** The demand queue as staff see it: a domain held by fewer than 5 people shows neither its name nor its count. */
  async demandView(ctx: AdminContext, meta: AdminCallMeta, limit = 100): Promise<DemandView> {
    await this.audited(ctx, meta, 'admin.contacts.demand_viewed');
    const [rows, summary] = await Promise.all([this.deps.repo.listDemand(10_000), this.deps.repo.demandSummary()]);
    const shown = rows.filter((r) => r.holderCount >= SHOW_FROM);
    return {
      refreshedAt: summary.refreshedAt?.toISOString() ?? null,
      domains: shown.slice(0, limit).map((r) => ({ domain: r.domain, holders: r.holderCount })),
      fewerThanFive: rows.length - shown.length,
    };
  }

  /** Found contacts waiting for review, each with its source and snippet. The domain is shown with no count and no person. */
  async foundView(ctx: AdminContext, meta: AdminCallMeta, limit = 100): Promise<{ contacts: FoundContactView[] }> {
    await this.audited(ctx, meta, 'admin.contacts.review_viewed');
    const rows = await this.deps.repo.listFound(limit);
    return {
      contacts: rows.map((r) => ({
        id: r.id,
        company: { id: r.companyId, name: r.companyName, domain: r.domain },
        channel: r.channel as 'email' | 'web_form',
        value: r.value,
        sourceUrl: r.sourceUrl,
        snippet: r.snippet,
        status: 'auto_found' as const,
        foundBy: r.foundBy,
        foundAt: r.foundAt.toISOString(),
      })),
    };
  }
}
