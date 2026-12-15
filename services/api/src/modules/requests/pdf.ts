/**
 * A small PDF writer for the proof pack (ROADMAP 7.1), so no PDF library is needed. It lays out plain text on A4 pages in
 * the two standard Helvetica fonts, which every PDF reader has built in, so nothing is embedded.
 *
 * Limitation: the standard fonts only cover WinAnsi (Latin letters, digits and common punctuation). Any other
 * character, for example Devanagari, is written as "?" and counted in `replaced`, so the caller can say so in the file.
 */

export type PdfBlock =
  | { kind: 'title'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'field'; label: string; value: string }
  | { kind: 'small'; text: string }
  | { kind: 'space' };

export interface PdfDocument {
  title: string;
  /** Written into the file's information dictionary. */
  createdAt: Date;
  blocks: PdfBlock[];
}

export interface PdfResult {
  bytes: Buffer;
  pages: number;
  /** Characters the standard fonts cannot show, written as "?". */
  replaced: number;
}

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 56;
const TEXT_W = PAGE_W - 2 * MARGIN;
const LABEL_W = 150;

// Helvetica glyph widths (per 1000 units) for character codes 32 to 126, from the standard font metrics.
const WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584,
  556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278,
  278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
  334, 260, 334, 584,
];

/** Unicode characters outside Latin-1 that WinAnsi has, with their byte. */
const WIN_ANSI_EXTRA: Record<string, number> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
};

/** Characters with no WinAnsi byte that have a fair plain spelling. */
const SPELLED: Record<string, string> = { '₹': 'Rs.', '→': '->', '←': '<-', '✓': 'v', ' ': ' ' };

/** Text as WinAnsi bytes. Anything else becomes "?", and is counted. */
export function toWinAnsi(text: string): { bytes: number[]; replaced: number } {
  const bytes: number[] = [];
  let replaced = 0;
  for (const ch of text) {
    const spelled = SPELLED[ch];
    if (spelled !== undefined) {
      for (const c of spelled) bytes.push(c.charCodeAt(0));
      continue;
    }
    const code = ch.codePointAt(0) ?? 63;
    if ((code >= 32 && code <= 126) || (code >= 0xa0 && code <= 0xff)) bytes.push(code);
    else if (WIN_ANSI_EXTRA[ch] !== undefined) bytes.push(WIN_ANSI_EXTRA[ch]);
    else if (ch === '\t') bytes.push(32);
    else {
      bytes.push(63);
      replaced++;
    }
  }
  return { bytes, replaced };
}

const glyphWidth = (byte: number): number => (byte >= 32 && byte <= 126 ? (WIDTHS[byte - 32] ?? 556) : 556);

/** Width in points. Bold glyphs are a little wider, so they are measured 6% larger to stay inside the margin. */
export function textWidth(bytes: number[], size: number, bold = false): number {
  const units = bytes.reduce((sum, b) => sum + glyphWidth(b), 0);
  return (units * size * (bold ? 1.06 : 1)) / 1000;
}

/** Splits one paragraph's bytes into lines that fit `width`. A word longer than a line is cut. */
export function wrap(bytes: number[], width: number, size: number, bold = false): number[][] {
  const words: number[][] = [];
  let current: number[] = [];
  for (const b of bytes) {
    if (b === 32) {
      words.push(current);
      current = [];
    } else current.push(b);
  }
  words.push(current);
  const lines: number[][] = [];
  let line: number[] = [];
  for (const word of words) {
    const candidate = line.length ? [...line, 32, ...word] : word;
    if (textWidth(candidate, size, bold) <= width) {
      line = candidate;
      continue;
    }
    if (line.length) lines.push(line);
    let rest = word;
    while (textWidth(rest, size, bold) > width) {
      let cut = rest.length - 1;
      while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > width) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  lines.push(line);
  return lines;
}

/** A PDF literal string: printable ASCII as is, the three special characters escaped, every other byte in octal. */
function literal(bytes: number[]): string {
  let out = '(';
  for (const b of bytes) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) out += `\\${String.fromCharCode(b)}`;
    else if (b >= 32 && b <= 126) out += String.fromCharCode(b);
    else out += `\\${b.toString(8).padStart(3, '0')}`;
  }
  return `${out})`;
}

interface Run {
  x: number;
  y: number;
  bold: boolean;
  size: number;
  bytes: number[];
}

/** Lays the blocks out on pages and writes the file. */
export function renderPdf(doc: PdfDocument): PdfResult {
  let replaced = 0;
  const pages: Run[][] = [[]];
  let y = PAGE_H - MARGIN;
  const page = (): Run[] => pages[pages.length - 1] as Run[];
  const need = (height: number) => {
    if (y - height < MARGIN) {
      pages.push([]);
      y = PAGE_H - MARGIN;
    }
  };
  const encode = (text: string) => {
    const r = toWinAnsi(text);
    replaced += r.replaced;
    return r.bytes;
  };
  const paragraph = (text: string, size: number, bold: boolean, x = MARGIN, width = TEXT_W) => {
    const lead = size * 1.4;
    for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
      for (const line of wrap(encode(raw), width, size, bold)) {
        need(lead);
        y -= lead;
        page().push({ x, y, bold, size, bytes: line });
      }
    }
  };

  for (const block of doc.blocks) {
    switch (block.kind) {
      case 'title':
        paragraph(block.text, 16, true);
        y -= 6;
        break;
      case 'heading':
        need(40);
        y -= 10;
        paragraph(block.text, 12, true);
        y -= 2;
        break;
      case 'text':
        paragraph(block.text, 10, false);
        break;
      case 'small':
        paragraph(block.text, 8.5, false);
        break;
      case 'space':
        y -= 8;
        break;
      case 'field': {
        const label = wrap(encode(block.label), LABEL_W - 8, 10, true);
        const value = block.value.replace(/\r\n?/g, '\n').split('\n').flatMap((p) => wrap(encode(p), TEXT_W - LABEL_W, 10));
        const lead = 14;
        const rows = Math.max(label.length, value.length);
        for (let i = 0; i < rows; i++) {
          need(lead);
          y -= lead;
          const l = label[i];
          const v = value[i];
          if (l?.length) page().push({ x: MARGIN, y, bold: true, size: 10, bytes: l });
          if (v?.length) page().push({ x: MARGIN + LABEL_W, y, bold: false, size: 10, bytes: v });
        }
        break;
      }
    }
  }

  // Page numbers, now that the count is known.
  const total = pages.length;
  pages.forEach((runs, i) => {
    const bytes = encode(`${doc.title} · page ${i + 1} of ${total}`);
    runs.push({ x: MARGIN, y: MARGIN / 2, bold: false, size: 8, bytes });
  });

  // Objects: 1 catalog, 2 page tree, 3 regular font, 4 bold font, 5 information, then a page and its content per page.
  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 6 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${total} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const date = doc.createdAt.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  objects[5] = `<< /Title ${literal(toWinAnsi(doc.title).bytes)} /Producer (Erase.me) /CreationDate (D:${date}Z) >>`;
  pages.forEach((runs, i) => {
    const content = runs
      .map((r) => `BT /${r.bold ? 'F2' : 'F1'} ${r.size} Tf ${r.x.toFixed(2)} ${r.y.toFixed(2)} Td ${literal(r.bytes)} Tj ET`)
      .join('\n');
    const pageId = pageIds[i] as number;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`;
  });

  // Everything above is ASCII, so string length is byte length.
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = out.length;
    out += `${id} 0 obj\n${objects[id] as string}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) out += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return { bytes: Buffer.from(out, 'latin1'), pages: total, replaced };
}
