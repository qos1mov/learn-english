import {describe, expect, it} from 'vitest';
import {READING_PASSAGES} from '../content/readingPassages';
import {
  estimateReadingBand,
  formatReadingTimer,
  gradeReadingAttempt,
  isReadingAnswerCorrect,
  normalizeReadingAnswer,
} from './reading';

describe('READING_PASSAGES content integrity', () => {
  it('provides 3 passages with 6-8 questions covering all 4 question types', () => {
    expect(READING_PASSAGES).toHaveLength(3);
    for (const passage of READING_PASSAGES) {
      expect(passage.questions.length).toBeGreaterThanOrEqual(6);
      expect(passage.questions.length).toBeLessThanOrEqual(8);
      const types = new Set(passage.questions.map(q => q.type));
      expect(types).toEqual(new Set(['tfng', 'mcq', 'heading', 'gap']));
      expect(passage.vocabulary.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('ensures every evidenceQuote is an exact substring of its evidenceParagraphId', () => {
    for (const passage of READING_PASSAGES) {
      const byId = new Map(passage.paragraphs.map(p => [p.id, p.text]));
      for (const q of passage.questions) {
        const paragraphText = byId.get(q.evidenceParagraphId);
        expect(paragraphText, `${passage.id}/${q.id} missing paragraph ${q.evidenceParagraphId}`).toBeDefined();
        expect(q.evidenceQuote.length).toBeGreaterThan(0);
        expect(
          paragraphText!.includes(q.evidenceQuote),
          `${passage.id}/${q.id} quote "${q.evidenceQuote}" not found in paragraph ${q.evidenceParagraphId}`,
        ).toBe(true);
        expect(q.trapExplanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });
});

describe('reading grading & normalization', () => {
  it('normalizes whitespace, case, and trailing punctuation', () => {
    expect(normalizeReadingAnswer('  Transpiration. ')).toBe('transpiration');
    expect(normalizeReadingAnswer('Stormwater   channels!')).toBe('stormwater channels');
    expect(normalizeReadingAnswer('“basalt adzes”')).toBe('basalt adzes');
  });

  it('grades gap, tfng, mcq, and heading answers accurately', () => {
    const passage = READING_PASSAGES[0];
    const allCorrect = Object.fromEntries(passage.questions.map(q => [q.id, q.correctAnswer]));
    const full = gradeReadingAttempt(passage, allCorrect);
    expect(full.correct).toBe(passage.questions.length);
    expect(full.percentage).toBe(100);
    expect(full.band).toBe(9.0);

    const gapQ = passage.questions.find(q => q.type === 'gap')!;
    expect(isReadingAnswerCorrect(gapQ, '  TRANSPIRATION. ')).toBe(true);
    expect(isReadingAnswerCorrect(gapQ, 'evaporation')).toBe(false);
  });

  it('accepts valid alternative answers for gap questions', () => {
    const passage2 = READING_PASSAGES[1];
    const ninetyQ = passage2.questions.find(q => q.id === 'p2-q7')!;
    expect(isReadingAnswerCorrect(ninetyQ, '90')).toBe(true);
    expect(isReadingAnswerCorrect(ninetyQ, 'ninety')).toBe(true);
  });

  it('estimates IELTS Reading bands monotonically', () => {
    expect(estimateReadingBand(0, 7)).toBe(0);
    expect(estimateReadingBand(4, 7)).toBe(6.0);
    expect(estimateReadingBand(6, 7)).toBe(7.5);
    expect(estimateReadingBand(7, 7)).toBe(9.0);
  });

  it('formats countdown timer as MM:SS', () => {
    expect(formatReadingTimer(1200)).toBe('20:00');
    expect(formatReadingTimer(65)).toBe('01:05');
    expect(formatReadingTimer(-5)).toBe('00:00');
  });
});
