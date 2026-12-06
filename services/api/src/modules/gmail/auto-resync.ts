import type { ScheduledTask } from '../../jobs/scheduler.js';
import type { GmailRepository } from './gmail.repository.js';
import type { ScanService } from './scan.service.js';

/** The hours a person can choose between. 0 is Off. The default is 24 (roadmap 1.13). */
export const AUTO_RESYNC_CHOICES = [0, 6, 12, 24] as const;
export type AutoResyncHours = (typeof AUTO_RESYNC_CHOICES)[number];
export const DEFAULT_AUTO_RESYNC_HOURS = 24;

/** How often the task looks for inboxes that are due, and how many it starts in one run (Gmail is not hammered). */
export const AUTO_RESYNC_CHECK_MS = 15 * 60_000;
const BATCH = 20;

/** After a failed scan the next automatic try waits this long: 15 minutes, doubling, up to 6 hours. */
export const resyncBackoffMs = (failures: number): number => Math.min(15 * 60_000 * 2 ** Math.max(0, failures - 1), 6 * 3_600_000);

export interface AutoResyncCounts {
  due: number;
  started: number;
  failed: number;
}

/**
 * Rescans each connected inbox on the schedule its owner chose. Only inboxes that are connected, whose owner is active
 * and whose last scan is old enough are due; one with a scan already running, or in its back-off, is skipped. A
 * disconnected inbox, a revoked grant (status `error`) and an account being deleted are never due. Counts only in logs.
 */
export class AutoResync {
  constructor(
    private readonly repo: Pick<GmailRepository, 'listDueForResync'>,
    private readonly scans: Pick<ScanService, 'start'>,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async runOnce(): Promise<AutoResyncCounts> {
    const counts: AutoResyncCounts = { due: 0, started: 0, failed: 0 };
    const due = await this.repo.listDueForResync(this.now(), BATCH);
    counts.due = due.length;
    for (const inbox of due) {
      try {
        const { created } = await this.scans.start(inbox.userId, inbox.id);
        if (created) counts.started += 1;
      } catch {
        counts.failed += 1;
      }
    }
    return counts;
  }

  /** For the scheduler: one lock-guarded task, never two at once. */
  task(): ScheduledTask {
    return { name: 'auto-resync', everyMs: AUTO_RESYNC_CHECK_MS, run: () => this.runOnce() };
  }
}
