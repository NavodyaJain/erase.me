import { sql } from 'drizzle-orm';
import { check, date, index, integer, numeric, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { companies } from './companies.js';
import { ts } from './_shared.js';

/**
 * The public registry's numbers for each company (ROADMAP 10.2, PRD F9). Counts only: no person, request, address or
 * text. Recomputed from request events by the refresh job under one methodology version (modules/registry), so a
 * correction to the events changes the numbers everywhere. Public views read this table and nothing else.
 */
export const registryStats = pgTable(
  'registry_stats',
  {
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id),
    methodologyVersion: integer('methodology_version').notNull(),
    /** The rolling window, by the day a request was sent. Both ends inclusive. */
    windowStart: date('window_start', { mode: 'string' }).notNull(),
    windowEnd: date('window_end', { mode: 'string' }).notNull(),
    /** Counted requests (sent, real, by email, not bounced, past the reply window or replied) and the people behind them. */
    countedRequests: integer('counted_requests').notNull(),
    distinctUsers: integer('distinct_users').notNull(),
    inProgress: integer('in_progress').notNull(),
    excludedWebForm: integer('excluded_web_form').notNull(),
    excludedBounced: integer('excluded_bounced').notNull(),
    excludedTestSend: integer('excluded_test_send').notNull(),
    noReply: integer('no_reply').notNull(),
    repliedNoAnswer: integer('replied_no_answer').notNull(),
    reportedErased: integer('reported_erased').notNull(),
    reportedRefused: integer('reported_refused').notNull(),
    reportedInfoRequested: integer('reported_info_requested').notNull(),
    reportedLegalReason: integer('reported_legal_reason').notNull(),
    /** Median days from sending to the first reply from the company's domain. Null with no reply. */
    medianReplyDays: numeric('median_reply_days', { precision: 6, scale: 2, mode: 'number' }),
    refreshedAt: ts('refreshed_at').notNull(),
  },
  (t) => [
    primaryKey({ name: 'registry_stats_pkey', columns: [t.companyId, t.methodologyVersion] }),
    index('registry_stats_version_idx').on(t.methodologyVersion),
    check(
      'registry_stats_counts_nonneg',
      sql`least(${t.countedRequests}, ${t.distinctUsers}, ${t.inProgress}, ${t.excludedWebForm}, ${t.excludedBounced}, ${t.excludedTestSend}, ${t.noReply}, ${t.repliedNoAnswer}, ${t.reportedErased}, ${t.reportedRefused}, ${t.reportedInfoRequested}, ${t.reportedLegalReason}) >= 0`,
    ),
    // Every counted request is in exactly one category.
    check(
      'registry_stats_categories_add_up',
      sql`${t.countedRequests} = ${t.noReply} + ${t.repliedNoAnswer} + ${t.reportedErased} + ${t.reportedRefused} + ${t.reportedInfoRequested} + ${t.reportedLegalReason}`,
    ),
    check('registry_stats_window_order', sql`${t.windowStart} <= ${t.windowEnd}`),
  ],
);
