import { renderPdf, type PdfBlock, type PdfResult } from './pdf.js';
import type { OutcomeValue } from './outcomes.js';

/**
 * The proof pack (PRD F7, ROADMAP 7.1): one PDF that records a sent request. It holds the text the person approved and
 * sent, when it went and where, what happened after (from request events and reply labels, never from reply text),
 * and the fingerprint of every draft version. A version that was never approved appears by fingerprint only, so the
 * file carries no email text beyond what was approved.
 */

export interface ProofPackDraft {
  version: number;
  /** Null for the first request; the follow-up's number otherwise. */
  followup: number | null;
  hash: string;
  createdAt: Date;
  createdBy: 'template' | 'ai' | 'user';
  approved: boolean;
  sent: boolean;
}

export interface ProofPackText {
  to: string;
  subject: string;
  body: string;
  hash: string;
}

export interface ProofPackInput {
  requestId: string;
  companyName: string;
  channel: 'email' | 'web_form';
  sentAt: Date;
  dueAt: Date | null;
  generatedAt: Date;
  /** The first request exactly as approved and sent (or copied into the company's form). */
  sentText: ProofPackText;
  followups: Array<{ sequence: number; channel: 'email' | 'web_form'; sentAt: Date; text: ProofPackText }>;
  events: Array<{ type: string; actor: 'user' | 'system' | 'admin'; at: Date }>;
  replies: { count: number; automaticCount: number; firstAt: Date | null; lastAt: Date | null; senderMatch: 'company' | 'other' | 'unknown' | null };
  labels: Array<{ label: string; source: string; at: Date }>;
  outcome: OutcomeValue | null;
  drafts: ProofPackDraft[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST_OFFSET_MS = 330 * 60_000;
const two = (n: number) => String(n).padStart(2, '0');

/** "15 Dec 2026, 15:00 IST (09:30 UTC)": India time first, for the people this is for, and UTC beside it. */
export function formatTime(d: Date): string {
  const ist = new Date(d.getTime() + IST_OFFSET_MS);
  const day = `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
  return `${day}, ${two(ist.getUTCHours())}:${two(ist.getUTCMinutes())} IST (${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC)`;
}

/** "1 Dec 2026, 15:00 IST": for the timeline, where the full form would not fit beside the event. */
export function formatShort(d: Date): string {
  const ist = new Date(d.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}, ${two(ist.getUTCHours())}:${two(ist.getUTCMinutes())} IST`;
}

/** A SHA-256 fingerprint on two lines of 32, so it never breaks at an odd place. */
const fingerprint = (hash: string): string => `${hash.slice(0, 32)}\n${hash.slice(32)}`;

/** What each request event means, in plain words. The person is "you": the file is theirs. */
const EVENT_WORDS: Record<string, string> = {
  drafted: 'Draft prepared',
  edited: 'You edited the draft',
  approved: 'You approved the draft',
  sent: 'Sent from your Gmail',
  submitted: 'You said you sent it through the company’s web form',
  bounced: 'The message could not be delivered (bounce)',
  reply_received: 'A reply arrived on the thread',
  reply_dismissed: 'You said a message from the company was not a reply',
  reply_label: 'A reply was labelled',
  outcome_set: 'You recorded what the company answered',
  followup_drafted: 'Follow-up prepared',
  followup_approved: 'You approved the follow-up',
  followup_sent: 'Follow-up sent',
  closed: 'Closed',
};

const OUTCOME_WORDS: Record<OutcomeValue, string> = {
  confirmed_erased: 'The company confirmed erasure (reported by you)',
  refused: 'The company refused (reported by you)',
  needs_more_info: 'The company asked for more information (reported by you)',
  legal_reason_cited: 'The company cited a legal record-keeping reason (reported by you)',
  no_answer_yet: 'No answer yet',
};

const LABEL_WORDS: Record<string, string> = {
  deleted: 'says the data was erased',
  info_requested: 'asks for more information',
  refused: 'refuses',
  other: 'other',
};

const MATCH_WORDS = { company: 'from the company’s own domain', other: 'from another domain', unknown: 'sender’s domain not known' } as const;

function textBlocks(text: ProofPackText, channel: 'email' | 'web_form'): PdfBlock[] {
  return [
    { kind: 'field', label: channel === 'web_form' ? 'Form' : 'To', value: text.to },
    { kind: 'field', label: 'Subject', value: text.subject },
    { kind: 'field', label: 'Fingerprint', value: fingerprint(text.hash) },
    { kind: 'space' },
    { kind: 'text', text: text.body },
  ];
}

export function proofPackBlocks(p: ProofPackInput): PdfBlock[] {
  const blocks: PdfBlock[] = [
    { kind: 'title', text: `Proof pack: erasure request to ${p.companyName}` },
    {
      kind: 'small',
      text: `Made by Erase.me from its own records on ${formatTime(p.generatedAt)}. It shows the text you approved, when it went, and what happened after. Erase.me keeps no reply text, so replies appear here only as times and labels. Times are India time (IST). A copy of what you sent is also in your own Gmail.`,
    },
    { kind: 'heading', text: 'The request' },
    { kind: 'field', label: 'Company', value: p.companyName },
    { kind: 'field', label: 'Sent', value: formatTime(p.sentAt) },
    { kind: 'field', label: 'How', value: p.channel === 'web_form' ? 'Copied into the company’s web form by you' : 'Email from your Gmail' },
    { kind: 'field', label: p.channel === 'web_form' ? 'Company’s form' : 'Sent to', value: p.sentText.to },
    ...(p.dueAt ? [{ kind: 'field' as const, label: 'Reply asked for by', value: formatTime(p.dueAt) }] : []),
    { kind: 'field', label: 'Request id', value: p.requestId },
    { kind: 'heading', text: 'The text you approved' },
    ...textBlocks(p.sentText, p.channel),
  ];

  for (const f of p.followups) {
    blocks.push({ kind: 'heading', text: `Follow-up ${f.sequence}` }, { kind: 'field', label: 'Sent', value: formatTime(f.sentAt) }, ...textBlocks(f.text, f.channel));
  }

  blocks.push({ kind: 'heading', text: 'Replies' });
  if (p.replies.count === 0 && p.replies.automaticCount === 0) {
    blocks.push({ kind: 'text', text: 'No reply has been found on the thread so far.' });
  } else {
    blocks.push({ kind: 'field', label: 'Replies', value: `${p.replies.count} from a person, ${p.replies.automaticCount} automatic` });
    if (p.replies.firstAt) blocks.push({ kind: 'field', label: 'First', value: formatTime(p.replies.firstAt) });
    if (p.replies.lastAt) blocks.push({ kind: 'field', label: 'Latest', value: formatTime(p.replies.lastAt) });
    if (p.replies.senderMatch) blocks.push({ kind: 'field', label: 'First reply', value: MATCH_WORDS[p.replies.senderMatch] });
  }
  for (const l of p.labels) {
    blocks.push({ kind: 'field', label: formatShort(l.at), value: `Labelled: ${LABEL_WORDS[l.label] ?? l.label}${l.source === 'admin' ? ' (checked by Erase.me staff)' : ''}` });
  }
  if (p.outcome) blocks.push({ kind: 'field', label: 'Outcome', value: OUTCOME_WORDS[p.outcome] });

  blocks.push({ kind: 'heading', text: 'Timeline' });
  for (const e of p.events) {
    const words = EVENT_WORDS[e.type] ?? e.type;
    blocks.push({ kind: 'field', label: formatShort(e.at), value: e.actor === 'admin' ? `${words} (Erase.me staff)` : words });
  }

  blocks.push(
    { kind: 'heading', text: 'Draft fingerprints' },
    {
      kind: 'small',
      text: 'A fingerprint is a SHA-256 hash of a draft’s recipient, subject and text. The same text always gives the same fingerprint, and any change gives a different one, so it shows which version you approved. Versions you did not approve are listed by fingerprint only.',
    },
  );
  for (const d of p.drafts) {
    const what = d.followup === null ? `Request, version ${d.version}` : `Follow-up ${d.followup}, version ${d.version}`;
    const marks = [d.approved ? 'approved by you' : null, d.sent ? 'sent' : null].filter(Boolean).join(', ');
    blocks.push({ kind: 'field', label: what, value: `${fingerprint(d.hash)}\n${formatShort(d.createdAt)}${marks ? ` · ${marks}` : ''}` });
  }
  return blocks;
}

export function renderProofPack(p: ProofPackInput): PdfResult {
  const first = renderPdf({ title: 'Erase.me proof pack', createdAt: p.generatedAt, blocks: proofPackBlocks(p) });
  if (first.replaced === 0) return first;
  // Say so in the file itself rather than leave unexplained question marks.
  const note: PdfBlock = {
    kind: 'small',
    text: `${first.replaced} character(s) in this file could not be shown with the standard PDF fonts and appear as "?". The exact text is in the copy in your Gmail, and the fingerprints are computed from the exact text.`,
  };
  const blocks = proofPackBlocks(p);
  blocks.splice(2, 0, note);
  return renderPdf({ title: 'Erase.me proof pack', createdAt: p.generatedAt, blocks });
}
