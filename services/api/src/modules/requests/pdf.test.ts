import { describe, expect, it } from 'vitest';
import { renderPdf, textWidth, toWinAnsi, wrap } from './pdf.js';

const at = new Date('2026-12-15T09:30:00.000Z');

/** The xref table must point at each object exactly, or readers will refuse or repair the file. */
function checkXref(pdf: string): void {
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(pdf)?.[1]);
  expect(pdf.slice(start, start + 4)).toBe('xref');
  const [, countText] = /^xref\n0 (\d+)\n/.exec(pdf.slice(start)) ?? [];
  const count = Number(countText);
  const rows = pdf.slice(start).split('\n').slice(3, 2 + count);
  rows.forEach((row, i) => {
    const offset = Number(row.slice(0, 10));
    expect(pdf.slice(offset, offset + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
  });
}

describe('the proof pack PDF writer', () => {
  it('writes a valid file with the text in it', () => {
    const out = renderPdf({ title: 'Proof pack', createdAt: at, blocks: [{ kind: 'title', text: 'Proof pack' }, { kind: 'field', label: 'Sent to', value: 'privacy@example.com' }, { kind: 'text', text: 'Dear Grievance Officer (privacy)' }] });
    const pdf = out.bytes.toString('latin1');
    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.endsWith('%%EOF\n')).toBe(true);
    expect(pdf).toContain('(privacy@example.com) Tj');
    expect(pdf).toContain('(Dear Grievance Officer \\(privacy\\)) Tj');
    expect(pdf).toContain('/CreationDate (D:20261215093000Z)');
    expect(out.pages).toBe(1);
    expect(out.replaced).toBe(0);
    checkXref(pdf);
  });

  it('wraps long text inside the margins and moves to a new page when one fills', () => {
    const long = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
    const out = renderPdf({ title: 'Proof pack', createdAt: at, blocks: [{ kind: 'text', text: long }, { kind: 'text', text: long }] });
    expect(out.pages).toBeGreaterThan(1);
    const pdf = out.bytes.toString('latin1');
    expect(pdf).toContain(`/Count ${out.pages}`);
    expect(pdf).toContain(`page ${out.pages} of ${out.pages}`);
    checkXref(pdf);
    for (const line of wrap(toWinAnsi(long).bytes, 483, 10)) expect(textWidth(line, 10)).toBeLessThanOrEqual(483);
  });

  it('cuts a word too long for one line instead of letting it run off the page', () => {
    const lines = wrap(toWinAnsi('x'.repeat(500)).bytes, 100, 10);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(textWidth(line, 10)).toBeLessThanOrEqual(100);
  });

  it('writes Latin-1 and typographic punctuation as WinAnsi bytes, and counts what it cannot show', () => {
    expect(toWinAnsi('café – “ok” ₹500').bytes).toEqual([...'caf'].map((c) => c.charCodeAt(0)).concat([0xe9, 32, 0x96, 32, 0x93, 111, 107, 0x94, 32, 82, 115, 46, 53, 48, 48]));
    const out = renderPdf({ title: 'Proof pack', createdAt: at, blocks: [{ kind: 'text', text: 'नमस्ते é' }] });
    expect(out.replaced).toBe(6);
    expect(out.bytes.toString('latin1')).toContain('(?????? \\351) Tj');
  });
});
