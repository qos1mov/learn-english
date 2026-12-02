import {describe, expect, it} from 'vitest';
import {PLACEMENT_QUESTIONS} from '../content/placementTest';
import {bandToCefr, scorePlacement} from './placement';

describe('placementTest content', () => {
  it('has 12 multi-level questions covering all 4 skills', () => {
    expect(PLACEMENT_QUESTIONS).toHaveLength(12);
    const skills = new Set(PLACEMENT_QUESTIONS.map(q => q.skill));
    expect(skills).toEqual(new Set(['vocab', 'grammar', 'reading', 'listening']));

    for (const q of PLACEMENT_QUESTIONS) {
      expect(q.bandWeight).toBeGreaterThanOrEqual(4.0);
      expect(q.bandWeight).toBeLessThanOrEqual(9.0);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});

describe('scorePlacement', () => {
  it('returns Band 9.0 and CEFR C2 when all answers are correct', () => {
    const allRight = PLACEMENT_QUESTIONS.map(q => q.correctIndex);
    const res = scorePlacement(allRight);

    expect(res.overallBand).toBe(9.0);
    expect(res.cefr).toBe('C2');
    expect(res.correctCount).toBe(12);
    expect(res.totalCount).toBe(12);
    expect(res.missed).toHaveLength(0);
    expect(res.skillBands).toEqual({vocab: 9.0, grammar: 9.0, reading: 9.0, listening: 9.0});
    expect(res.roadmap.length).toBeGreaterThanOrEqual(3);
  });

  it('returns Band 4.0 and CEFR A2 when all answers are wrong or missing', () => {
    const allWrong = PLACEMENT_QUESTIONS.map(q => (q.correctIndex + 1) % q.options.length);
    const res = scorePlacement(allWrong);

    expect(res.overallBand).toBe(4.0);
    expect(res.cefr).toBe('A2');
    expect(res.correctCount).toBe(0);
    expect(res.missed).toHaveLength(12);
    expect(res.skillBands).toEqual({vocab: 4.0, grammar: 4.0, reading: 4.0, listening: 4.0});
  });

  it('detects the weakest skill accurately and tailors the roadmap to it', () => {
    // Get everything right except grammar questions
    const answers = PLACEMENT_QUESTIONS.map(q =>
      q.skill === 'grammar' ? (q.correctIndex + 1) % q.options.length : q.correctIndex,
    );
    const res = scorePlacement(answers);

    expect(res.weakestSkill).toBe('grammar');
    expect(res.skillBands.grammar).toBe(4.0);
    expect(res.skillBands.vocab).toBe(9.0);
    expect(res.roadmap[0].targetSkill).toBe('grammar');
    expect(res.roadmap[0].titleUz.length).toBeGreaterThan(5);
    expect(res.roadmap[0].actionEn.length).toBeGreaterThan(5);
  });

  it('accepts a map of questionId -> selectedIndex as answers', () => {
    const mapAnswers: Record<string, number> = {};
    for (const q of PLACEMENT_QUESTIONS) {
      mapAnswers[q.id] = q.correctIndex;
    }
    const res = scorePlacement(mapAnswers);
    expect(res.overallBand).toBe(9.0);
    expect(res.correctCount).toBe(12);
  });

  it('scores higher when harder (higher bandWeight) questions are answered correctly', () => {
    // Only the 4 easiest questions (one per skill, lowest bandWeight)
    const easyOnly = PLACEMENT_QUESTIONS.map((q, idx) =>
      idx % 3 === 0 ? q.correctIndex : (q.correctIndex + 1) % q.options.length,
    );
    // Only the 4 hardest questions (one per skill, highest bandWeight)
    const hardOnly = PLACEMENT_QUESTIONS.map((q, idx) =>
      idx % 3 === 2 ? q.correctIndex : (q.correctIndex + 1) % q.options.length,
    );

    const easyRes = scorePlacement(easyOnly);
    const hardRes = scorePlacement(hardOnly);
    expect(hardRes.overallBand).toBeGreaterThan(easyRes.overallBand);
  });

  it('maps bands to expected CEFR levels', () => {
    expect(bandToCefr(4.0)).toBe('A2');
    expect(bandToCefr(4.5)).toBe('B1');
    expect(bandToCefr(5.5)).toBe('B2');
    expect(bandToCefr(7.0)).toBe('C1');
    expect(bandToCefr(8.5)).toBe('C2');
  });
});
