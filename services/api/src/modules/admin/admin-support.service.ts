import { Problems } from '../../common/errors.js';
import type { AuditRepository } from '../audit/audit.repository.js';
import type { ContactsRepository } from '../contacts/contacts.repository.js';
import type { AdminCallMeta, AdminContext } from './admin-auth.service.js';
import type { AdminSupportRepository, RequestStatus, SupportUser } from './admin-support.repository.js';

/** How long a reveal lasts (PRD F11). */
export const REVEAL_MINUTES = 10;

/**
 * An address with most of it hidden: the first letter of the name and of the domain, and the domain's ending.
 * `navodya@gmail.com` → `n***@g***.com`. Never reversible, never the same length as the original.
 */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.toLowerCase().split('@');
  const dot = domain.lastIndexOf('.');
  const ending = dot > 0 ? domain.slice(dot) : '';
  return `${local.charAt(0) || '*'}***@${domain.charAt(0) || '*'}***${ending}`;
}

export interface SupportUserView {
  id: string;
  email: string;
  masked: boolean;
  /** When this staff member's reveal ends. Null while the addresses are masked. */
  revealedUntil: string | null;
  status: SupportUser['status'];
  createdAt: string;
  deletionDueAt: string | null;
  inboxes: Array<{ id: string; email: string; status: string; connectedAt: string; lastScanAt: string | null }>;
  companies: Record<string, number>;
  requests: Record<string, number>;
}

/**
 * The admin Users screen (ROADMAP 3.2) and the Requests, Overview and Operations screens (3.5), PRD F11. Addresses are
 * masked unless the staff member has an active reveal, which only an owner can make, with a reason, for 10 minutes.
 * Every read is recorded in the audit log before anything is returned (F11-AC1), and an address never goes into the
 * audit log or the logs. Nothing here sends, approves or changes a request (F11-AC2).
 */
export class AdminSupportService {
  constructor(
    private readonly repo: AdminSupportRepository,
    private readonly contacts: ContactsRepository,
    private readonly audit: AuditRepository,
    private readonly now: () => Date = () => new Date(),
    private readonly discoveryEnabled: boolean = false,
  ) {}

  private record(ctx: AdminContext, meta: AdminCallMeta, action: string, target?: { type: string; id: string }, reason?: string): Promise<void> {
    return this.audit.record({
      actorType: 'admin',
      actorId: ctx.admin.id,
      role: ctx.admin.role,
      action,
      ...(target ? { targetType: target.type, targetId: target.id } : {}),
      ...(reason ? { reason } : {}),
      ip: meta.ip,
      requestId: meta.requestId,
    });
  }

  /** Exact look-up by address. The address searched for is not written to the audit log; each person found is. */
  async lookUp(ctx: AdminContext, meta: AdminCallMeta, email: string): Promise<{ users: Array<{ id: string; email: string; status: string; createdAt: string }> }> {
    const ids = await this.repo.findUserIdsByEmail(email.trim());
    if (ids.length === 0) await this.record(ctx, meta, 'admin.users.looked_up');
    for (const id of ids) await this.record(ctx, meta, 'admin.users.looked_up', { type: 'user', id });
    const users = (await Promise.all(ids.map((id) => this.repo.user(id)))).filter((u): u is SupportUser => u !== undefined);
    return { users: users.map((u) => ({ id: u.id, email: maskEmail(u.email), status: u.status, createdAt: u.createdAt.toISOString() })) };
  }

  /** One person: masked, unless this staff member holds an active reveal for them. */
  async user(ctx: AdminContext, meta: AdminCallMeta, userId: string): Promise<SupportUserView> {
    const u = await this.repo.user(userId);
    if (!u) throw Problems.notFound('No such person.');
    const reveal = await this.repo.activeReveal(ctx.admin.id, userId, this.now());
    await this.record(ctx, meta, reveal ? 'admin.user.viewed_revealed' : 'admin.user.viewed', { type: 'user', id: userId });
    const show = (e: string) => (reveal ? e : maskEmail(e));
    return {
      id: u.id,
      email: show(u.email),
      masked: !reveal,
      revealedUntil: reveal?.expiresAt.toISOString() ?? null,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      deletionDueAt: u.deletionDueAt?.toISOString() ?? null,
      inboxes: u.inboxes.map((i) => ({ id: i.id, email: show(i.email), status: i.status, connectedAt: i.connectedAt.toISOString(), lastScanAt: i.lastScanAt?.toISOString() ?? null })),
      companies: u.companies,
      requests: u.requests,
    };
  }

  /** Owner only (the route checks): shows the addresses for 10 minutes. The reason goes into the audit log first. */
  async reveal(ctx: AdminContext, meta: AdminCallMeta, userId: string, reason: string): Promise<SupportUserView> {
    const u = await this.repo.user(userId);
    if (!u) throw Problems.notFound('No such person.');
    const at = this.now();
    const expiresAt = new Date(at.getTime() + REVEAL_MINUTES * 60_000);
    await this.record(ctx, meta, 'admin.user.revealed', { type: 'user', id: userId }, reason);
    await this.repo.addReveal(ctx.admin.id, userId, reason, at, expiresAt);
    return {
      id: u.id,
      email: u.email,
      masked: false,
      revealedUntil: expiresAt.toISOString(),
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      deletionDueAt: u.deletionDueAt?.toISOString() ?? null,
      inboxes: u.inboxes.map((i) => ({ id: i.id, email: i.email, status: i.status, connectedAt: i.connectedAt.toISOString(), lastScanAt: i.lastScanAt?.toISOString() ?? null })),
      companies: u.companies,
      requests: u.requests,
    };
  }

  /** Requests, newest first: status, company and dates. No address, text or reply. Page with `before`. */
  async requests(ctx: AdminContext, meta: AdminCallMeta, q: { status?: RequestStatus; before?: string; limit?: number }) {
    await this.record(ctx, meta, 'admin.requests.viewed');
    const limit = q.limit ?? 50;
    const rows = await this.repo.requests({ ...(q.status ? { status: q.status } : {}), ...(q.before ? { before: new Date(q.before) } : {}), limit });
    return {
      requests: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        company: r.company,
        channel: r.channel,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        sentAt: r.sentAt?.toISOString() ?? null,
        dueAt: r.dueAt?.toISOString() ?? null,
        followupsSent: r.followupsSent,
      })),
      nextBefore: rows.length === limit ? (rows[rows.length - 1]?.createdAt.toISOString() ?? null) : null,
    };
  }

  async overview(ctx: AdminContext, meta: AdminCallMeta) {
    await this.record(ctx, meta, 'admin.overview.viewed');
    const now = this.now();
    const [o, awaitingReview] = await Promise.all([this.repo.overview(now), this.contacts.countFound()]);
    return { generatedAt: now.toISOString(), ...o, attention: { ...o.attention, contactsToReview: awaitingReview } };
  }

  async operations(ctx: AdminContext, meta: AdminCallMeta) {
    await this.record(ctx, meta, 'admin.operations.viewed');
    const now = this.now();
    const [o, demand, awaitingReview] = await Promise.all([this.repo.operations(now), this.contacts.demandSummary(), this.contacts.countFound()]);
    return {
      generatedAt: now.toISOString(),
      scans: o.scans,
      inboxes: o.inboxes,
      jobs: o.jobs.map((j) => ({ task: j.task, lastRunAt: j.lastRunAt.toISOString(), dryRun: j.dryRun, counts: j.counts })),
      registryRefreshedAt: o.registryRefreshedAt?.toISOString() ?? null,
      contacts: {
        demandRefreshedAt: demand.refreshedAt?.toISOString() ?? null,
        domainsQueued: demand.domains,
        discoveryEnabled: this.discoveryEnabled,
        lastDiscoveryAt: demand.lastDiscoveryAt?.toISOString() ?? null,
        awaitingReview,
      },
    };
  }
}
