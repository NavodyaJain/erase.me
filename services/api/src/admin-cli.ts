// `pnpm --filter @erase/api admin <command> <email>`: see modules/admin/admin-commands.ts.
// Prints ids, never addresses, so the output is safe to paste into a ticket.
import { loadEnv } from './config/env.js';
import { createDb } from './db/client.js';
import { AdminCommandError, runAdminCommand } from './modules/admin/admin-commands.js';
import { createAdminRepository } from './modules/admin/admin.repository.js';
import { createAuditRepository } from './modules/audit/audit.repository.js';

const env = loadEnv();
const { db, close } = createDb(env.DATABASE_URL);
try {
  process.stdout.write(`${await runAdminCommand({ repo: createAdminRepository(db), audit: createAuditRepository(db) }, process.argv.slice(2))}\n`);
} catch (err) {
  if (!(err instanceof AdminCommandError)) throw err;
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
} finally {
  await close();
}
