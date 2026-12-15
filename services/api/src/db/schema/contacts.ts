import { sql } from 'drizzle-orm';
import { check, date, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { companies } from './companies.js';
import { grievanceStatus } from './enums.js';
import { createdAt, idCheck, ts, updatedAt } from './_shared.js';

export const CONTACT_FOUND_BY = ['catalog', 'discovery', 'user', 'admin'] as const;

/**
 * The demand queue (ADR 0013, ROADMAP 3A.1): domains of companies that people have and the directory has no verified
 * contact for, with how many people have them. Domain and count only: no user, inbox or request is referenced, so
 * nothing here can lead back to a person. Small counts are kept as they are and hidden only where they are shown.
 * Rewritten by the daily `contact-demand` job; a domain nobody has any more is set to 0, never deleted.
 */
export const contactDemand = pgTable(
  'contact_demand',
  {
    domain: text('domain').primaryKey(),
    holderCount: integer('holder_count').notNull(),
    refreshedAt: ts('refreshed_at').notNull(),
    /** When discovery last looked at this domain's public pages. Null: not yet. */
    discoveryCheckedAt: ts('discovery_checked_at'),
  },
  (t) => [
    check('contact_demand_count_nonneg', sql`${t.holderCount} >= 0`),
    check('contact_demand_domain_format', sql`${t.domain} ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'`),
    index('contact_demand_discovery_idx').on(t.discoveryCheckedAt),
  ],
);

/**
 * Contacts found for a company, each with where it came from (ADR 0013). Discovery writes `auto_found` rows: a literal
 * address or form found on the company's own public page, with that page's URL and the passage it came from. An
 * `auto_found` contact is never used for sending: sending still reads the reviewed contact on `companies`, and only a
 * review (ROADMAP 3A.3) can make a contact `verified`, which needs a verified date.
 */
export const companyContacts = pgTable(
  'company_contacts',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id),
    channel: text('channel').notNull(),
    /** The address (channel `email`) or the form's URL (channel `web_form`), exactly as the page gave it. */
    value: text('value').notNull(),
    sourceUrl: text('source_url').notNull(),
    snippet: text('snippet').notNull(),
    status: grievanceStatus('status').notNull(),
    foundBy: text('found_by').notNull(),
    foundAt: ts('found_at').notNull(),
    verifiedOn: date('verified_on', { mode: 'string' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    idCheck(t, 'company_contacts', 'cct'),
    uniqueIndex('company_contacts_company_value_key').on(t.companyId, t.channel, t.value),
    index('company_contacts_status_idx').on(t.status),
    check('company_contacts_channel_valid', sql`${t.channel} in ('email', 'web_form')`),
    check('company_contacts_found_by_valid', sql`${t.foundBy} in ('catalog', 'discovery', 'user', 'admin')`),
    check('company_contacts_source_https', sql`${t.sourceUrl} ~ '^https://[^[:space:]]+$'`),
    check('company_contacts_snippet_length', sql`char_length(${t.snippet}) BETWEEN 1 AND 500`),
    check(
      'company_contacts_value_format',
      sql`(${t.channel} = 'email' AND ${t.value} ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$') OR (${t.channel} = 'web_form' AND ${t.value} ~ '^https://[^[:space:]]+$')`,
    ),
    // Only a review makes a contact verified, and a verified contact always says when it was checked.
    check('company_contacts_verified_has_date', sql`${t.status} <> 'verified' OR ${t.verifiedOn} IS NOT NULL`),
  ],
);
