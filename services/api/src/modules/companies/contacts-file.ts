/**
 * The local contacts file (roadmap 1.9): grievance contacts for the owner's own test inbox, kept in data/contacts/local/,
 * which git ignores. Read in development and test only. A row is `verified` (a person checked it) or `auto_found` (nobody
 * has yet: it can be drafted and shown, never approved or sent, PRD F6-AC8). Rows listed for a manual check are never read.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { COMPANY_CATEGORIES } from '../../db/schema/enums.js';

const here = path.dirname(fileURLToPath(import.meta.url));
/** From src/modules/companies or dist/modules/companies up to the repository root. */
export const DEFAULT_CONTACTS_FILE = path.resolve(here, '../../../../../data/contacts/local/test-inbox-contacts.json');

type Category = (typeof COMPANY_CATEGORIES)[number];

/** Lenders, brokers and wallets wait for the records rules (roadmap 1.9 and 2.2): their contacts are not loaded. */
const HELD_BACK: ReadonlySet<Category> = new Set<Category>(['loan_app', 'wallet_payments', 'broker_investing', 'credit']);

const CATEGORIES: Record<string, Category> = {
  loan_app: 'loan_app', 'loan app': 'loan_app', wallet_payments: 'wallet_payments', wallet: 'wallet_payments', payments: 'wallet_payments',
  broker_investing: 'broker_investing', broker: 'broker_investing', credit: 'credit', ecommerce: 'ecommerce', shopping: 'ecommerce',
  travel: 'travel', streaming: 'streaming', education: 'education', social: 'social', saas: 'saas', software: 'saas', games: 'games', other: 'other',
};

const https = z
  .string()
  .max(2000)
  .regex(/^https:\/\/\S+$/);
const Row = z.object({
  company: z.string().min(1).max(80),
  domain: z.string().regex(/^[a-z0-9]+([.-][a-z0-9]+)*\.[a-z]{2,}$/i),
  category: z.string().optional(),
  channel: z.enum(['email', 'web_form', 'in_app_form']),
  email: z.string().email().nullish(),
  form_url: https.nullish(),
  source_url: https,
  source_note: z.string().max(500).nullish(),
  found_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['verified', 'auto_found']),
});

export interface LocalContact {
  name: string;
  domain: string;
  category: Category;
  channel: 'email' | 'web_form';
  email: string | null;
  formUrl: string | null;
  sourceUrl: string;
  sourceNote: string | null;
  foundOn: string;
  status: 'verified' | 'auto_found';
  fictional: boolean;
}

const onExample = (value: string): boolean => /(@|^https:\/\/([a-z0-9-]+\.)*)example\.com(\/|$)/i.test(value);

/** Reads the file's `contacts`. A row that fails the rules is counted and left out; its values are never logged. */
export function parseContactsFile(text: string): { contacts: LocalContact[]; rejected: number } {
  const file = z.object({ contacts: z.array(z.unknown()) }).passthrough().parse(JSON.parse(text.replace(/^\uFEFF/, '')));
  const contacts: LocalContact[] = [];
  let rejected = 0;
  for (const raw of file.contacts) {
    const row = Row.safeParse(raw);
    const r = row.success ? row.data : undefined;
    const category = r ? (CATEGORIES[(r.category ?? 'other').toLowerCase()] ?? 'other') : 'other';
    if (!r || (r.channel === 'email' && !r.email) || HELD_BACK.has(category)) {
      rejected += 1;
      continue;
    }
    const email = r.channel === 'email' ? (r.email as string) : null;
    // A form or in-app form with no address of its own: the page it was found on is where the person goes.
    const formUrl = r.channel === 'email' ? null : (r.form_url ?? r.source_url);
    contacts.push({
      name: r.company,
      domain: r.domain.toLowerCase(),
      category,
      channel: r.channel === 'email' ? 'email' : 'web_form',
      email,
      formUrl,
      sourceUrl: r.source_url,
      sourceNote: r.source_note ?? null,
      foundOn: r.found_on,
      status: r.status,
      fictional: onExample((email ?? formUrl) as string),
    });
  }
  return { contacts, rejected };
}

/** Undefined when there is no file: most machines have none. */
export function readContactsFile(file: string): { contacts: LocalContact[]; rejected: number } | undefined {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw err;
  }
  return parseContactsFile(text);
}
