// prepublish:ignore-file  (this file defines the rules, so it contains the patterns)
// Pre-publish check (ROADMAP PF.2, PRD F13). Run before anything under docs/ is published on the product site.
// Flags personal data, secrets, real company contacts and local paths in documents, and metadata in images
// that could carry them (PNG text and EXIF chunks, JPEG EXIF). It finds likely problems; the owner still
// reads every page before it is published (PF.9).
// Escape hatches: put `prepublish:ignore` on a line, or `prepublish:ignore-file` in the first 5 lines.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Address domains that are sample data by definition (RFC 2606) or the project's own. */
export const ALLOWED_EMAIL_DOMAINS = [/(^|\.)example\.(com|org|net|test)$/i, /\.(test|example|invalid|localhost)$/i, /(^|\.)erase\.me$/i, /^anthropic\.com$/i];

const EMAIL = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g;

export const RULES = [
  {
    id: 'email',
    re: EMAIL,
    // A password inside a database address (`user:pass@host`) is the connection-string rule's.
    keep: (m) => m.input[m.index - 1] !== ':' && !ALLOWED_EMAIL_DOMAINS.some((d) => d.test(m[1])),
    message: 'a real email address (a person or a real company contact); use an example.com address',
  },
  { id: 'phone', re: /(?:\+91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, message: 'looks like an Indian mobile number' },
  { id: 'phone-intl', re: /\+(?!91)\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g, message: 'looks like a phone number' },
  { id: 'aadhaar', re: /\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g, message: 'looks like an Aadhaar number' },
  { id: 'pan', re: /\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/g, message: 'looks like a PAN' },
  { id: 'private-key', re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g, message: 'a private key' },
  { id: 'aws-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, message: 'an AWS access key' },
  { id: 'github-token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/g, message: 'a GitHub token' },
  { id: 'google-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/g, message: 'a Google API key' },
  { id: 'google-oauth', re: /\bGOCSPX-[0-9A-Za-z_-]{20,}\b|\b\d{6,}-[0-9a-z]{32}\.apps\.googleusercontent\.com\b/g, message: 'a Google OAuth client id or secret' },
  { id: 'slack-token', re: /\bxox[abposr]-[0-9A-Za-z-]{10,}\b/g, message: 'a Slack token' },
  { id: 'api-key', re: /\bsk-(?:ant-|proj-|live_|test_)?[A-Za-z0-9_-]{20,}\b/g, message: 'an API secret key' },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, message: 'a signed token (JWT)' },
  {
    id: 'secret-assignment',
    re: /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\b\s*[:=]\s*["']?([^\s"'`<>]{12,})/gi,
    keep: (m) => !/^(?:\$\{|<|change-?me|example|placeholder|x{4,}|\*{4,}|your[_-])/i.test(m[1]),
    message: 'a secret written as a value',
  },
  { id: 'connection-string', re: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:/@]+:([^\s@/]+)@([^\s/:]+)/gi, keep: (m) => !/^(?:localhost|127\.0\.0\.1|db|postgres)$/i.test(m[2]), message: 'a database address with a password' },
  { id: 'local-path', re: /(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/(?!user\/|runner\/|node\/)[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\[^\\\s]+\\|file:\/\/\/)/g, message: 'a path on someone\'s computer' },
];

/** Every rule match in a text, by line, with the file's and lines' escape hatches applied. */
export function findProblems(text, rules = RULES) {
  const head = text.split('\n', 5).join('\n');
  if (head.includes('prepublish:ignore-file')) return [];
  const lines = text.split('\n');
  const out = [];
  lines.forEach((line, i) => {
    if (line.includes('prepublish:ignore')) return;
    for (const rule of rules) {
      rule.re.lastIndex = 0;
      for (const m of line.matchAll(rule.re)) {
        if (rule.keep && !rule.keep(m)) continue;
        out.push({ rule: rule.id, line: i + 1, match: m[0], message: rule.message });
      }
    }
  });
  return out;
}

/**
 * Metadata in an image that could carry personal data: PNG text chunks (checked with the text rules) and any EXIF
 * block, which can hold a camera, an author, a time and a location. Pixels are not read; the owner looks at them.
 */
export function imageProblems(buf, ext) {
  const out = [];
  if (ext === '.png') {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length < 8 || !buf.subarray(0, 8).equals(sig)) return [{ rule: 'image', line: 0, match: '', message: 'not a readable PNG' }];
    let off = 8;
    while (off + 8 <= buf.length) {
      const len = buf.readUInt32BE(off);
      const type = buf.toString('latin1', off + 4, off + 8);
      const data = buf.subarray(off + 8, off + 8 + len);
      if (type === 'eXIf') out.push({ rule: 'image-exif', line: 0, match: 'eXIf', message: 'EXIF metadata (can hold an author, device, time or place); strip it' });
      if (type === 'tEXt' || type === 'iTXt') {
        const text = data.toString(type === 'iTXt' ? 'utf8' : 'latin1').replace(/\0+/g, ': ');
        for (const p of findProblems(text)) out.push({ ...p, line: 0, message: `${p.message} (in ${type} metadata)` });
      }
      if (type === 'zTXt') out.push({ rule: 'image-text', line: 0, match: 'zTXt', message: 'compressed text metadata; strip it or check it by hand' });
      if (type === 'IEND') break;
      off += 12 + len;
    }
  } else if (ext === '.jpg' || ext === '.jpeg') {
    if (buf.includes(Buffer.from('Exif\0\0', 'latin1'))) out.push({ rule: 'image-exif', line: 0, match: 'Exif', message: 'EXIF metadata (can hold an author, device, time or place); strip it' });
    for (const p of findProblems(buf.toString('latin1'))) if (p.rule !== 'phone' && p.rule !== 'phone-intl') out.push({ ...p, line: 0 });
  }
  return out;
}

const TEXT_EXT = new Set(['.md', '.mdx', '.html', '.htm', '.css', '.js', '.mjs', '.json', '.txt', '.svg', '.yml', '.yaml', '.csv']);
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg']);
const SKIP_DIR = new Set(['node_modules', '.git', '_runtime']);
/** What PF.3 to PF.5 would publish. */
export const SCAN_ROOTS = ['docs'];

function* walk(p) {
  const st = fs.statSync(p, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isFile()) {
    yield p;
    return;
  }
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (e.isDirectory() && SKIP_DIR.has(e.name)) continue;
    yield* walk(path.join(p, e.name));
  }
}

export function checkFiles(root, roots = SCAN_ROOTS) {
  const results = [];
  const unchecked = [];
  for (const r of roots) {
    for (const file of walk(path.join(root, r))) {
      const rel = path.relative(root, file).split(path.sep).join('/');
      const ext = path.extname(file).toLowerCase();
      let problems;
      if (TEXT_EXT.has(ext)) problems = findProblems(fs.readFileSync(file, 'utf8'));
      else if (IMAGE_EXT.has(ext)) problems = imageProblems(fs.readFileSync(file), ext);
      else {
        if (path.basename(file) !== '.gitkeep') unchecked.push(rel);
        continue;
      }
      if (problems.length) results.push({ file: rel, problems });
    }
  }
  return { results, unchecked };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  const { results, unchecked } = checkFiles(root, args.length ? args : SCAN_ROOTS);
  for (const { file, problems } of results)
    for (const p of problems) console.error(`${file}${p.line ? `:${p.line}` : ''}  [${p.rule}] "${p.match}" - ${p.message}`);
  for (const f of unchecked) console.error(`${f}  [unchecked] this kind of file is not read; check it by hand`);
  const n = results.reduce((k, r) => k + r.problems.length, 0);
  if (n || unchecked.length) {
    console.error(`\nPre-publish check failed: ${n} problem(s), ${unchecked.length} file(s) not checked.`);
    process.exit(1);
  }
  console.log('Pre-publish check passed. Read every page before publishing it (PF.9).');
}
