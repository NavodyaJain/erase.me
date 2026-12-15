import { describe, expect, it } from 'vitest';
import { maskEmail } from './admin-support.service.js';

describe('maskEmail', () => {
  it('keeps the first letter of the name and domain and the ending only', () => {
    expect(maskEmail('Sample.Person@Example.com')).toBe('s***@e***.com');
    expect(maskEmail('a@b.co.in')).toBe('a***@b***.in');
    expect(maskEmail('odd')).toBe('o***@****');
  });
});
