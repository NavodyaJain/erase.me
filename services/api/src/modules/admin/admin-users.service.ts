import { Problems } from '../../common/errors.js';
import type { AuditQuery, AuditRepository, AuditRow } from '../audit/audit.repository.js';
import type { AdminCallMeta, AdminContext } from './admin-auth.service.js';
import type { AdminRepository, AdminRole, AdminStatus, AdminUser } from './admin.repository.js';

export interface AdminView {
  id: string;
  email: string;
  name: string | null;
  role: AdminRole;
  status: AdminStatus;
  secondFactor: 'set_up' | 'not_set_up';
  lastSignInAt: string | null;
  createdAt: string;
}

export const adminView = (a: AdminUser): AdminView => ({
  id: a.id,
  email: a.email,
  name: a.name,
  role: a.role,
  status: a.status,
  secondFactor: a.totpConfirmedAt ? 'set_up' : 'not_set_up',
  lastSignInAt: a.lastSignInAt?.toISOString() ?? null,
  createdAt: a.createdAt.toISOString(),
});

export interface AuditEntryView {
  id: string;
  at: string;
  actorType: AuditRow['actorType'];
  actorId: string | null;
  role: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  reason: string | null;
  ip: string | null;
  requestId: string | null;
}

const auditView = (r: AuditRow): AuditEntryView => ({ ...r, at: r.at.toISOString() });

/**
 * Owner-only staff management and the audit log (roadmap 3.1). Every read writes its audit entry before the data is
 * returned (TRD 6.2, PRD F11-AC1), and every change is audited with the owner's id, role and address.
 */
export class AdminUsersService {
  constructor(
    private readonly repo: AdminRepository,
    private readonly audit: AuditRepository,
    private readonly now: () => Date = () => new Date(),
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

  async list(ctx: AdminContext, meta: AdminCallMeta): Promise<AdminView[]> {
    await this.record(ctx, meta, 'admin.admins.viewed');
    return (await this.repo.list()).map(adminView);
  }

  async add(ctx: AdminContext, meta: AdminCallMeta, input: { email: string; role: AdminRole }): Promise<AdminView> {
    const created = await this.repo.create({ email: input.email, role: input.role, now: this.now() });
    if (!created) throw Problems.conflict('admin_exists', 'Already an admin', 'This address is already on the admin list.');
    await this.record(ctx, meta, 'admin.admin.added', { type: 'admin_user', id: created.id }, `role ${input.role}`);
    return adminView(created);
  }

  /**
   * Changes another admin's role or status, or clears their authenticator so they set it up again (a lost phone).
   * Nobody changes their own row here: that keeps at least one owner, and stops an owner locking themselves out.
   * Disabling or clearing the authenticator ends that admin's sessions at once.
   */
  async update(
    ctx: AdminContext,
    meta: AdminCallMeta,
    id: string,
    patch: { role?: AdminRole; status?: AdminStatus; resetSecondFactor?: boolean },
  ): Promise<AdminView> {
    if (id === ctx.admin.id) throw Problems.conflict('cannot_change_self', 'You cannot change your own access', 'Ask another owner to make this change.');
    const before = await this.repo.findById(id);
    if (!before) throw Problems.notFound();
    const now = this.now();
    const target = { type: 'admin_user', id };
    let after = before;
    if (patch.role !== undefined || patch.status !== undefined) {
      after = (await this.repo.update(id, { ...(patch.role ? { role: patch.role } : {}), ...(patch.status ? { status: patch.status } : {}) }, now)) ?? before;
    }
    if (patch.role !== undefined && patch.role !== before.role) {
      await this.record(ctx, meta, 'admin.admin.role_changed', target, `${before.role} to ${patch.role}`);
    }
    if (patch.status !== undefined && patch.status !== before.status) {
      if (patch.status === 'disabled') await this.repo.revokeAllSessions(id, now);
      await this.record(ctx, meta, patch.status === 'disabled' ? 'admin.admin.disabled' : 'admin.admin.enabled', target);
    }
    if (patch.resetSecondFactor) {
      await this.repo.clearTotp(id, now);
      await this.repo.revokeAllSessions(id, now);
      await this.record(ctx, meta, 'admin.admin.second_factor_reset', target);
      after = (await this.repo.findById(id)) ?? after;
    }
    return adminView(after);
  }

  /** The audit log, newest first. Looking at it is itself recorded, before the entries are returned. */
  async auditLog(ctx: AdminContext, meta: AdminCallMeta, q: AuditQuery): Promise<{ entries: AuditEntryView[]; nextBefore: string | null }> {
    await this.record(ctx, meta, 'admin.audit.viewed');
    const rows = await this.audit.list({ ...q, limit: q.limit + 1 });
    const page = rows.slice(0, q.limit);
    return { entries: page.map(auditView), nextBefore: rows.length > q.limit ? (page[page.length - 1]?.id ?? null) : null };
  }
}
