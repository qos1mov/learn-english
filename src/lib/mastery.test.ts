import {describe, expect, it} from 'vitest';
import {readyUnits} from '../content/index';
import type {LevelExam} from '../content/levelSchema';
import {g1} from '../content/tracks';
import {emptyProgress} from '../state/model';
import {newItem} from './srs';
import {
  MASTERY_THRESHOLD,
  WEEKLY_TEST_LIMIT,
  buildWeeklyTest,
  gradeLevelExam,
  isUnitMastered,
  unlockedUnits,
} from './mastery';

describe('mastery', () => {
  it('defines MASTERY_THRESHOLD as 0.8 (80%)', () => {
    expect(MASTERY_THRESHOLD).toBe(0.8);
  });

  it('requires all unit lessons completed and >= 80% average bestAccuracy', () => {
    const units = readyUnits(g1);
    const u1 = units[0];
    const p = emptyProgress('u1', 'g1');

    // Uncompleted -> not mastered
    expect(isUnitMastered(u1, p)).toBe(false);

    // Completed with 75% -> not mastered
    for (const l of u1.lessons) {
      p.completed[l.id] = {
        firstCompleted: '2026-12-01',
        lastCompleted: '2026-12-01',
        times: 1,
        bestAccuracy: 75,
      };
    }
    expect(isUnitMastered(u1, p)).toBe(false);

    // Completed with 80% -> mastered
    for (const l of u1.lessons) {
      p.completed[l.id].bestAccuracy = 80;
    }
    expect(isUnitMastered(u1, p)).toBe(true);

    // Also supports 0..1 ratio scale
    for (const l of u1.lessons) {
      p.completed[l.id].bestAccuracy = 0.85;
    }
    expect(isUnitMastered(u1, p)).toBe(true);
  });

  it('keeps the first unit always unlocked and unlocks next units only after >= 80% mastery', () => {
    const units = readyUnits(g1);
    expect(units.length).toBeGreaterThanOrEqual(2);

    const p = emptyProgress('u1', 'g1');
    const initial = unlockedUnits(g1, p);
    expect(initial.map(u => u.id)).toEqual([units[0].id]);
    expect(initial[0].id).toBe('g1-a1-u0');

    // Complete u1 at 70% -> u2 still locked
    for (const l of units[0].lessons) {
      p.completed[l.id] = {
        firstCompleted: '2026-12-01',
        lastCompleted: '2026-12-01',
        times: 1,
        bestAccuracy: 70,
      };
    }
    expect(unlockedUnits(g1, p).map(u => u.id)).toEqual([units[0].id]);

    // Raise u1 average to >= 80% -> u2 unlocks
    for (const l of units[0].lessons) {
      p.completed[l.id].bestAccuracy = 90;
    }
    expect(unlockedUnits(g1, p).map(u => u.id)).toEqual([units[0].id, units[1].id]);
  });

  it('builds a weekly test of up to 10 items prioritizing mistakes and recent practice', () => {
    const p = emptyProgress('u1', 'g1');
    for (let i = 0; i < 14; i++) {
      p.items[`w-item-${i}`] = {
        ...newItem(`w-item-${i}`, '2026-12-01'),
        seen: 2,
        correct: 2,
        lastSeen: '2026-12-01',
        box: 2,
      };
    }
    p.items['w-item-3'].wrong = 3;
    p.history.push({
      id: 'h1',
      date: '2026-12-02',
      kind: 'lesson',
      lessonId: 'g1-u1-l1',
      correct: 4,
      wrong: 1,
      seconds: 60,
      mistakes: ['w-item-7'],
    });

    const weekly = buildWeeklyTest(p, g1);
    expect(weekly.items.length).toBe(WEEKLY_TEST_LIMIT);
    expect(weekly.totalCount).toBe(10);
    // Recent mistake comes first, then weak item
    expect(weekly.items[0].itemId).toBe('w-item-7');
    expect(weekly.items[0].reason).toBe('mistake');
    expect(weekly.items[1].itemId).toBe('w-item-3');
    expect(weekly.items[1].reason).toBe('weak');
  });

  it('grades level exam enforcing 80% passMark and returning Uzbek explanations for missed items', () => {
    const exam: LevelExam = {
      passMark: 80,
      questions: [
        {id: 'q1', skill: 'grammar', prompt: 'Q1', options: ['a', 'b'], correctIndex: 0, explanationUz: 'Izoh 1'},
        {id: 'q2', skill: 'vocab', prompt: 'Q2', options: ['a', 'b'], correctIndex: 1, explanationUz: 'Izoh 2'},
        {id: 'q3', skill: 'reading', prompt: 'Q3', options: ['a', 'b'], correctIndex: 0, explanationUz: 'Izoh 3'},
        {id: 'q4', skill: 'listening', prompt: 'Q4', options: ['a', 'b'], correctIndex: 1, explanationUz: 'Izoh 4'},
        {id: 'q5', skill: 'grammar', prompt: 'Q5', options: ['a', 'b'], correctIndex: 0, explanationUz: 'Izoh 5'},
      ],
    };

    // 4/5 = 80% -> pass
    const passRes = gradeLevelExam(exam, [0, 1, 0, 1, 1]);
    expect(passRes.scorePercent).toBe(80);
    expect(passRes.passed).toBe(true);
    expect(passRes.correctCount).toBe(4);
    expect(passRes.totalCount).toBe(5);
    expect(passRes.missed).toHaveLength(1);
    expect(passRes.missed[0].question.id).toBe('q5');
    expect(passRes.missed[0].explanationUz).toBe('Izoh 5');

    // 3/5 = 60% -> fail (record form)
    const failRes = gradeLevelExam(exam, {q1: 0, q2: 1, q3: 0, q4: 0, q5: 1});
    expect(failRes.scorePercent).toBe(60);
    expect(failRes.passed).toBe(false);
    expect(failRes.correctCount).toBe(3);
    expect(failRes.missed.map(m => m.question.id)).toEqual(['q4', 'q5']);
  });
});
