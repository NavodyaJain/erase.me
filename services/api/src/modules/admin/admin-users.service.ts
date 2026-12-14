import { AppError, Problems } from '../../common/errors.js';
import { AuditExportParams } from '../../contract/schemas.js';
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

/** The most entries one export holds. A wider export asks for a narrower range or filter instead. */
export const AUDIT_EXPORT_MAX_ROWS = 50_000;
const EXPORT_PAGE = 1_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const AUDIT_CSV_COLUMNS = ['id', 'at', 'actorType', 'actorId', 'role', 'action', 'targetType', 'targetId', 'reason', 'ip', 'requestId'] as const;

/**
 * One CSV cell (RFC 4180). A value a spreadsheet would read as a formula (it starts with = + - @, a tab or a carriage
 * return) gets a leading apostrophe, so opening the file never runs anything.
 */
export function csvCell(value: string | null): string {
  if (value === null) return '';
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export interface AuditExport {
  filename: string;
  csv: string;
  rows: number;
}

export type AuditExportQuery = ReturnType<typeof AuditExportParams.parse>;

/**
 * Owner-only staff management and the audit log (roadmap 3.1). Every read writes its audit entry before the data is
 * returned (TRD 6.2, PRD F11-AC1), and every change is audited with the owner's id, role and address.
 */
export class AdminUsersService {
  constructor(
    private readonly repo: AdminRepository,
    private readonly audit: AuditRepository,
    private readonly now: () => Date = () => new Date(),
    private readonly maxExportRows: number = AUDIT_EXPORT_MAX_ROWS,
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

  /**
   * The audit log for a range of days as CSV, oldest first (roadmap 3.7, PRD F11 "exportable"). The export is itself
   * recorded (`admin.audit.exported`, with the range) before any entry is read. Covers 30 days unless asked otherwise,
   * at most 366, and at most 50,000 entries.
   */
  async exportAuditLog(ctx: AdminContext, meta: AdminCallMeta, q: AuditExportQuery): Promise<AuditExport> {
    const today = this.now().toISOString().slice(0, 10);
    const to = q.to ?? today;
    const from = q.from ?? new Date(Date.parse(to) - 29 * DAY_MS).toISOString().slice(0, 10);
    const range = AuditExportParams.parse({ ...q, from, to }); // the 366-day limit, now that the defaults are filled in
    await this.record(ctx, meta, 'admin.audit.exported', undefined, `${from} to ${to}`);

    const filter = { actorType: range.actorType, actorId: range.actorId, action: range.action, targetType: range.targetType, targetId: range.targetId };
    const window = { from: new Date(`${from}T00:00:00.000Z`), to: new Date(Date.parse(`${to}T00:00:00.000Z`) + DAY_MS) };
    const rows: AuditRow[] = [];
    let before: string | undefined;
    for (;;) {
      const page = await this.audit.list({ ...filter, ...window, before, limit: Math.min(EXPORT_PAGE, this.maxExportRows + 1) });
      rows.push(...page);
      if (rows.length > this.maxExportRows) {
        throw new AppError(422, 'export_too_large', 'Too many entries for one export', `One export holds at most ${this.maxExportRows.toLocaleString('en')} entries. Choose fewer days or add a filter.`);
      }
      if (page.length < Math.min(EXPORT_PAGE, this.maxExportRows + 1)) break;
      before = page[page.length - 1]?.id;
    }

    const lines = [AUDIT_CSV_COLUMNS.join(',')];
    for (const r of rows.reverse()) {
      const v = auditView(r);
      lines.push(AUDIT_CSV_COLUMNS.map((c) => csvCell(v[c])).join(','));
    }
    return { filename: `erase-me-audit-${from}-to-${to}.csv`, csv: `${lines.join('\r\n')}\r\n`, rows: rows.length };
  }
}
