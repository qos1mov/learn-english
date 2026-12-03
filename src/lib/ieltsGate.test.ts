import {describe, expect, it} from 'vitest';
import {ESTIMATE_LABEL, IELTS_LOCKED_COPY, ieltsUnlocked} from './ieltsGate';

describe('ieltsUnlocked', () => {
  it('keeps IELTS locked for A1, A2 and B1', () => {
    expect(ieltsUnlocked('a1')).toBe(false);
    expect(ieltsUnlocked('a2')).toBe(false);
    expect(ieltsUnlocked('b1')).toBe(false);
  });
  it('opens IELTS from B2 upward', () => {
    expect(ieltsUnlocked('b2')).toBe(true);
    expect(ieltsUnlocked('c1')).toBe(true);
    expect(ieltsUnlocked('c2')).toBe(true);
  });
  it('locked copy contains no band number and no official-score claim', () => {
    const all = Object.values(IELTS_LOCKED_COPY).join(' ');
    expect(all).not.toMatch(/band\s*\d/i);
    expect(all).not.toMatch(/\b\d(\.\d)?\b/);
    expect(ESTIMATE_LABEL).toMatch(/rasmiy IELTS bali emas/);
  });
});
