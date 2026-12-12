import type { AuditRepository } from '../audit/audit.repository.js';
import type { AdminRepository } from './admin.repository.js';

/**
 * The two admin jobs that cannot be done in the admin app because nobody could sign in to do them:
 * adding the first owner, and clearing an owner's authenticator when no other owner can (a lost phone).
 * Run on the server by someone with database access. Both are written to the audit log as `system`.
 */
export const ADMIN_COMMAND_USAGE = [
  'Usage:',
  '  pnpm --filter @erase/api admin add-owner <email>   Add the first owner. Refused once an active owner exists.',
  '  pnpm --filter @erase/api admin reset-2fa <email>   Clear an admin’s authenticator and end their sessions.',
].join('\n');

export class AdminCommandError extends Error {}

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export async function runAdminCommand(
  deps: { repo: AdminRepository; audit: AuditRepository; now?: () => Date },
  args: string[],
): Promise<string> {
  const [command, rawEmail, extra] = args;
  const now = (deps.now ?? (() => new Date()))();
  if (!command || !rawEmail || extra !== undefined || !EMAIL.test(rawEmail)) throw new AdminCommandError(ADMIN_COMMAND_USAGE);
  const email = rawEmail.toLowerCase();

  if (command === 'add-owner') {
    const owners = (await deps.repo.list()).filter((a) => a.role === 'owner' && a.status === 'active');
    if (owners.length > 0) throw new AdminCommandError('An owner already exists. Add people from the admin app instead.');
    const created = await deps.repo.create({ email, role: 'owner', now });
    if (!created) throw new AdminCommandError('That address is already on the admin list.');
    await deps.audit.record({ actorType: 'system', action: 'admin.admin.added', targetType: 'admin_user', targetId: created.id, reason: 'role owner, from the command line' });
    return `Added ${created.id} as owner. They sign in with Google at this address and set up an authenticator app.`;
  }

  if (command === 'reset-2fa') {
    const admin = await deps.repo.findByEmail(email);
    if (!admin) throw new AdminCommandError('No admin has that address.');
    await deps.repo.clearTotp(admin.id, now);
    await deps.repo.revokeAllSessions(admin.id, now);
    await deps.audit.record({ actorType: 'system', action: 'admin.admin.second_factor_reset', targetType: 'admin_user', targetId: admin.id, reason: 'from the command line' });
    return `Cleared the authenticator for ${admin.id} and ended their sessions. They set it up again at the next sign-in.`;
  }

  throw new AdminCommandError(ADMIN_COMMAND_USAGE);
}
