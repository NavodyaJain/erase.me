// `pnpm --filter @erase/api metrics [from] [to]`: the success measures (roadmap 11.1, PRD section 10) as a Markdown table.
// Days are YYYY-MM-DD in UTC; without them, the 30 days up to today. Counts only, so the output is safe to paste anywhere.
import { ZodError } from 'zod';
import { loadEnv } from './config/env.js';
import { createDb } from './db/client.js';
import { createAuditRepository } from './modules/audit/audit.repository.js';
import { createMetricsRepository } from './modules/metrics/metrics.repository.js';
import { formatMetricsReport, MetricsService } from './modules/metrics/metrics.service.js';

const USAGE = 'Usage: pnpm --filter @erase/api metrics [from YYYY-MM-DD] [to YYYY-MM-DD]';
const [from, to, extra] = process.argv.slice(2);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
if (extra !== undefined || (from !== undefined && !DAY.test(from)) || (to !== undefined && !DAY.test(to))) {
  process.stderr.write(`${USAGE}\n`);
  process.exit(1);
}

const env = loadEnv();
const { db, close } = createDb(env.DATABASE_URL);
try {
  const service = new MetricsService(createMetricsRepository(db), createAuditRepository(db));
  const report = await service.report({ ...(from ? { from } : {}), ...(to ? { to } : {}) }, { actorType: 'system' });
  process.stdout.write(formatMetricsReport(report));
} catch (err) {
  if (!(err instanceof ZodError)) throw err;
  process.stderr.write(`${err.issues.map((i) => i.message).join('\n')}\n${USAGE}\n`);
  process.exitCode = 1;
} finally {
  await close();
}
