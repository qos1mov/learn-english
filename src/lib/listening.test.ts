import {describe, expect, it} from 'vitest';
import {LISTENING_SECTIONS} from '../content/listeningTests';
import {
  estimateListeningBand,
  gradeListeningAttempt,
  isListeningAnswerCorrect,
  normalizeListeningAnswer,
} from './listening';

describe('LISTENING_SECTIONS content integrity', () => {
  it('provides 4 sections (Parts 1-4) with 5-6 questions and valid transcript line indices', () => {
    expect(LISTENING_SECTIONS).toHaveLength(4);
    expect(LISTENING_SECTIONS.map(s => s.part)).toEqual([1, 2, 3, 4]);

    for (const section of LISTENING_SECTIONS) {
      expect(section.transcript.length).toBeGreaterThanOrEqual(6);
      expect(section.questions.length).toBeGreaterThanOrEqual(5);
      expect(section.questions.length).toBeLessThanOrEqual(6);

      for (const q of section.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(section.transcript.length);
        expect(q.trapExplanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });
});

describe('listening grading & band estimation', () => {
  it('normalizes case, punctuation, and leading currency symbols', () => {
    expect(normalizeListeningAnswer('  Karimova. ')).toBe('karimova');
    expect(normalizeListeningAnswer('£20')).toBe('20');
    expect(normalizeListeningAnswer('  8:30 ')).toBe('8:30');
  });

  it('grades gap, mcq, and matching questions and accepts British/American variants', () => {
    const part1 = LISTENING_SECTIONS[0];
    const allCorrect = Object.fromEntries(part1.questions.map(q => [q.id, q.correctAnswer]));
    const full = gradeListeningAttempt(part1, allCorrect);
    expect(full.correct).toBe(part1.questions.length);
    expect(full.percentage).toBe(100);
    expect(full.band).toBe(9.0);

    const part4 = LISTENING_SECTIONS[3];
    const tumourQ = part4.questions.find(q => q.id === 'l4-q5')!;
    expect(isListeningAnswerCorrect(tumourQ, 'tumor')).toBe(true);
    expect(isListeningAnswerCorrect(tumourQ, 'tumour')).toBe(true);
    expect(isListeningAnswerCorrect(tumourQ, 'cell')).toBe(false);
  });

  it('estimates IELTS Listening bands monotonically', () => {
    expect(estimateListeningBand(0, 5)).toBe(0);
    expect(estimateListeningBand(3, 5)).toBe(6.0);
    expect(estimateListeningBand(4, 5)).toBe(7.5);
    expect(estimateListeningBand(5, 5)).toBe(9.0);
  });
});
