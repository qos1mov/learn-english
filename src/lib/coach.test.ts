import {describe, expect, it} from 'vitest';
import {buildCoachFeedback} from './coach';

describe('buildCoachFeedback (Strict Uzbek Coach)', () => {
  it('calls out low effort when openSeconds > 180 and activeSeconds < 120', () => {
    const res = buildCoachFeedback({
      openSeconds: 300,
      activeSeconds: 45,
      timesLeft: 0,
      answers: 5,
      correctAnswers: 4,
      tooFastAnswers: 0,
    });
    expect(res.tone).toBe('strict');
    expect(res.reasons).toContain('low_effort');
    expect(res.message).toMatch(/45 soniya/);
    expect(res.nextStep.length).toBeGreaterThan(10);
  });

  it('calls out tab-leaving when timesLeft >= 3', () => {
    const res = buildCoachFeedback({
      openSeconds: 200,
      activeSeconds: 180,
      timesLeft: 4,
      answers: 6,
      correctAnswers: 5,
      tooFastAnswers: 0,
    });
    expect(res.tone).toBe('strict');
    expect(res.reasons).toContain('tab_leaving');
    expect(res.message).toMatch(/4 marta/);
    expect(res.nextStep).toMatch(/tab|diqqat/i);
  });

  it('calls out too-fast guessing when tooFastAnswers >= 2', () => {
    const res = buildCoachFeedback({
      openSeconds: 200,
      activeSeconds: 150,
      timesLeft: 0,
      answers: 8,
      correctAnswers: 6,
      tooFastAnswers: 3,
    });
    expect(res.tone).toBe('strict');
    expect(res.reasons).toContain('too_fast');
    expect(res.message).toMatch(/3 ta savolni/);
  });

  it('calls out low accuracy when < 60%', () => {
    const res = buildCoachFeedback({
      openSeconds: 240,
      activeSeconds: 200,
      timesLeft: 0,
      answers: 10,
      correctAnswers: 5,
      tooFastAnswers: 0,
    });
    expect(res.tone).toBe('strict');
    expect(res.reasons).toContain('low_accuracy');
    expect(res.message).toMatch(/50%/);
  });

  it('gives crisp earned praise when accuracy >= 85% and activeSeconds >= 300', () => {
    const res = buildCoachFeedback({
      openSeconds: 400,
      activeSeconds: 360,
      timesLeft: 0,
      answers: 20,
      correctAnswers: 18,
      tooFastAnswers: 0,
    });
    expect(res.tone).toBe('praise');
    expect(res.reasons).toContain('good_work');
    expect(res.message).toMatch(/90%/);
    expect(res.badge).toBe('Yaxshi natija');
  });

  it('acknowledges streak >= 3 with real active time', () => {
    const res = buildCoachFeedback({
      openSeconds: 180,
      activeSeconds: 150,
      timesLeft: 0,
      answers: 4,
      correctAnswers: 3,
      tooFastAnswers: 0,
      streak: 5,
    });
    expect(res.tone).toBe('praise');
    expect(res.reasons).toContain('streak');
    expect(res.message).toMatch(/5 kunlik/);
  });

  it('does not praise a streak if strict habit flags are triggered', () => {
    const res = buildCoachFeedback({
      openSeconds: 300,
      activeSeconds: 60,
      timesLeft: 3,
      answers: 5,
      correctAnswers: 2,
      tooFastAnswers: 2,
      streak: 7,
    });
    expect(res.tone).toBe('strict');
    expect(res.reasons).not.toContain('streak');
  });

  it('returns neutral idle reminder when no answers and < 30s active', () => {
    const res = buildCoachFeedback({
      openSeconds: 20,
      activeSeconds: 10,
      timesLeft: 0,
      answers: 0,
      correctAnswers: 0,
      tooFastAnswers: 0,
    });
    expect(res.tone).toBe('neutral');
    expect(res.reasons).toContain('idle');
  });
});
