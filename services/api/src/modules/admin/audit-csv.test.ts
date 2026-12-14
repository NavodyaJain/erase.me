import { describe, expect, it } from 'vitest';
import { csvCell } from './admin-users.service.js';

describe('a cell of the audit log export', () => {
  it('leaves plain values alone and empties a missing one', () => {
    expect(csvCell('admin.audit.viewed')).toBe('admin.audit.viewed');
    expect(csvCell(null)).toBe('');
  });

  it('quotes a comma, a quote or a line break', () => {
    expect(csvCell('one, two')).toBe('"one, two"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
  });

  it('never lets a spreadsheet read a value as a formula', () => {
    for (const v of ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', '\r=1']) expect(csvCell(v).replace(/^"/, '').startsWith("'")).toBe(true);
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
  });
});
