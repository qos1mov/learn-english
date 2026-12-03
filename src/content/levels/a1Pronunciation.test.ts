import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

describe('A1 pronunciation and alphabet drills (ROADMAP 5.2)', () => {
  it('has 10-15 drills with unique ids, Uzbek explanations and valid check answers', async () => {
    const a1 = await loadLevelContent('a1');
    const drills = a1.pronunciation ?? [];
    expect(drills.length).toBeGreaterThanOrEqual(10);
    expect(drills.length).toBeLessThanOrEqual(15);
    expect(new Set(drills.map(d => d.id)).size).toBe(drills.length);
    const kinds = new Set(drills.map(d => d.kind));
    for (const k of ['minimal-pair', 'letter-names', 'word-stress']) expect(kinds.has(k as never)).toBe(true);
    for (const d of drills) {
      expect(d.explanationUz.trim().length, d.id).toBeGreaterThan(10);
      expect(d.items.length, d.id).toBeGreaterThanOrEqual(2);
      expect(d.check.options, d.id).toContain(d.check.answer);
      expect(new Set(d.check.options).size, d.id).toBe(d.check.options.length);
      expect(d.check.audioText.trim().length, d.id).toBeGreaterThan(0);
      expect(d.check.explanationUz.trim().length, d.id).toBeGreaterThan(0);
    }
  });
});
