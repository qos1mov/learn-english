import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

describe('A1 unit checks and final assessment (ROADMAP 5.2)', () => {
  it('has 4-6 unit checks and one final assessment on guided days', async () => {
    const a1 = await loadLevelContent('a1');
    const cps = a1.checkpoints ?? [];
    const units = cps.filter(c => c.kind === 'unit');
    const finals = cps.filter(c => c.kind === 'final');
    expect(units.length).toBeGreaterThanOrEqual(4);
    expect(units.length).toBeLessThanOrEqual(6);
    expect(finals).toHaveLength(1);
    expect(finals[0].day).toBe(30);
    const days = units.map(c => c.day);
    expect([...days].sort((x, y) => x - y)).toEqual(days);
    for (const d of days) expect(d).toBeLessThan(30);
  });

  it('references real units, has valid answer keys and Uzbek explanations', async () => {
    const a1 = await loadLevelContent('a1');
    const unitIds = new Set(a1.units.map(u => u.id));
    const ids = new Set<string>();
    const prompts = new Set(a1.exam.questions.map(q => q.prompt));
    for (const c of a1.checkpoints ?? []) {
      expect(c.passMark).toBe(80);
      expect(c.unitIds.length).toBeGreaterThan(0);
      for (const u of c.unitIds) expect(unitIds.has(u)).toBe(true);
      expect(c.questions.length).toBeGreaterThanOrEqual(6);
      for (const q of c.questions) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        expect(prompts.has(q.prompt)).toBe(false);
        prompts.add(q.prompt);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('the final assessment integrates all four skills', async () => {
    const a1 = await loadLevelContent('a1');
    const fin = (a1.checkpoints ?? []).find(c => c.kind === 'final');
    expect(new Set(fin?.questions.map(q => q.skill))).toEqual(new Set(['grammar', 'vocab', 'reading', 'listening']));
  });
});
