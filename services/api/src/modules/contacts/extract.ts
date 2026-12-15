import { isOnDomain } from './safe-fetch.js';

/**
 * Rule-based contact extraction from a company's own public page (ROADMAP 3A.2, ADR 0013). Nothing is guessed: only an
 * address written on the page, or a link on the company's own domain, is taken, and only near words that name a
 * grievance or data protection contact. The passage it came from is kept as the snippet, so a reviewer can see why.
 * The page is data: nothing in it is followed or obeyed.
 */

export interface FoundContact {
  channel: 'email' | 'web_form';
  /** The address, or the form's https URL, exactly as the page gave it (addresses lowercased). */
  value: string;
  snippet: string;
}

const KEYWORDS = /grievance|data protection|privacy officer|nodal officer|\bdpo\b|data privacy|consent manager/i;
const ROLE_LOCAL = /^(grievance|privacy|dpo|dataprotection|data\.protection|data-protection|nodal|grievanceofficer|grievance\.officer|grievance-officer)/i;
const FORM_TEXT = /grievance|data (protection|privacy)|privacy request|rights request|erasure|delete (my )?(data|account)|data request/i;
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}/gi;
const NOT_AN_ADDRESS = /\.(png|jpe?g|gif|svg|webp|css|js)$/i;
const WINDOW_BEFORE = 200;
const WINDOW_AFTER = 120;
const NEAR_AFTER = 40;
const MAX_PER_PAGE = 10;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

/** The page's visible text: scripts, styles and comments removed, tags turned into spaces, whitespace collapsed. */
export function pageText(html: string): string {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(stripped).replace(/\s+/g, ' ').trim();
}

const snippetOf = (text: string, start: number, end: number): string => {
  const from = Math.max(0, start - WINDOW_BEFORE);
  const to = Math.min(text.length, end + WINDOW_AFTER);
  const s = `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`;
  return s.slice(0, 500);
};

export function extractContacts(html: string, pageUrl: string, domain: string): FoundContact[] {
  const found = new Map<string, FoundContact>();
  const add = (c: FoundContact) => {
    const key = `${c.channel} ${c.value}`;
    if (!found.has(key) && found.size < MAX_PER_PAGE && c.snippet.length > 0) found.set(key, c);
  };

  // Addresses written on the page, near a grievance or data protection word, or with a role name of their own.
  // The words that count for an address are the ones just before it, back to the address before it, and a few after,
  // so a grievance heading names the first address under it and not every address that follows.
  const text = pageText(html);
  let previousEnd = 0;
  for (const m of text.matchAll(EMAIL)) {
    const value = m[0].toLowerCase().replace(/\.$/, '');
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const near = text.slice(Math.max(previousEnd, start - WINDOW_BEFORE), Math.min(text.length, end + NEAR_AFTER));
    previousEnd = end;
    if (NOT_AN_ADDRESS.test(value)) continue;
    if (KEYWORDS.test(near) || ROLE_LOCAL.test(value.split('@')[0] as string)) add({ channel: 'email', value, snippet: snippetOf(text, start, end) });
  }

  // Links: a mailto that the text did not show, and a form on the company's own domain named as a grievance or data request.
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[1] as string);
    const raw = decodeEntities((href?.[1] ?? href?.[2] ?? href?.[3] ?? '').trim());
    const label = pageText(m[2] as string);
    if (!raw) continue;
    if (/^mailto:/i.test(raw)) {
      const value = decodeURIComponent(raw.slice(7).split('?')[0] as string).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,24}$/i.test(value)) continue;
      const at = text.indexOf(label);
      const snippet = at >= 0 && label ? snippetOf(text, at, at + label.length) : label || value;
      if (KEYWORDS.test(snippet) || ROLE_LOCAL.test(value.split('@')[0] as string)) add({ channel: 'email', value, snippet });
      continue;
    }
    if (!FORM_TEXT.test(label)) continue;
    let url: URL;
    try {
      url = new URL(raw, pageUrl);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' || !isOnDomain(url.hostname, domain)) continue;
    url.hash = '';
    const at = text.indexOf(label);
    add({ channel: 'web_form', value: url.toString(), snippet: at >= 0 ? snippetOf(text, at, at + label.length) : label.slice(0, 500) });
  }
  return [...found.values()];
}
