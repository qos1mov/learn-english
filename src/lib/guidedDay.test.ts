import {beforeEach, describe, expect, it} from 'vitest';
import {g1} from '../content/tracks';
import {allLessons, unitOfLesson} from '../content/index';
import {emptyProgress} from '../state/model';
import {newItem} from './srs';
import {
  DAILY_REVIEW_CAP,
  buildGuidedDayPlan,
  guidedDayProgress,
  guidedDayStorageKey,
  loadGuidedDay,
  markGuidedStepDone,
} from './guidedDay';

describe('guidedDay', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('builds an ordered 6-step daily plan with correct routes', () => {
    const p = emptyProgress('u1', 'g1');
    const plan = buildGuidedDayPlan(p, g1, '2026-12-02');

    expect(plan.steps).toHaveLength(6);
    expect(plan.steps.map(s => s.kind)).toEqual(['review', 'grammar', 'listening', 'speaking', 'reading', 'production']);
    expect(plan.steps.map(s => s.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(plan.steps[0].route).toBe('/review');
    expect(plan.steps[1].route).toMatch(/^\/lesson\//);
    // A1 learner: IELTS screens are locked below B2, so skill steps go to the level exercises.
    expect(plan.steps[2].route).toBe('/exam');
    expect(plan.steps[3].route).toBe('/exam');
    expect(plan.steps[4].route).toBe('/exam');
    expect(plan.steps[5].route).toBe('/writing');
  });

  it('opens the IELTS listening and reading screens once the next lesson is B2', () => {
    const p = emptyProgress('u1', 'g1');
    const lessons = allLessons(g1);
    const firstB2 = lessons.findIndex(l => /^B2\b/i.test(unitOfLesson(g1, l.id)?.level ?? ''));
    expect(firstB2).toBeGreaterThan(0);
    for (const l of lessons.slice(0, firstB2)) p.completed[l.id] = {day: '2026-12-01'} as never;
    const plan = buildGuidedDayPlan(p, g1, '2026-12-02');
    expect(plan.level).toBe('b2');
    expect(plan.steps[2].route).toBe('/listening');
    expect(plan.steps[3].route).toBe('/speaking');
    expect(plan.steps[4].route).toBe('/reading');
    expect(plan.steps[5].route).toBe('/writing');
  });

  it('caps due spaced-repetition reviews so missed days do not pile up as debt', () => {
    const p = emptyProgress('u1', 'g1');
    // 35 overdue items from a missed week
    for (let i = 0; i < 35; i++) {
      p.items[`w-test-${i}`] = {...newItem(`w-test-${i}`, '2026-11-20'), due: '2026-11-20'};
    }

    const plan = buildGuidedDayPlan(p, g1, '2026-12-02');
    const reviewStep = plan.steps[0];

    expect(reviewStep.meta.rawDueCount).toBe(35);
    expect(reviewStep.meta.dueCount).toBe(Math.min(DAILY_REVIEW_CAP, g1.reviewSessionCap));
    expect(reviewStep.meta.dueCount).toBeLessThanOrEqual(DAILY_REVIEW_CAP);
  });

  it('selects the next uncompleted lesson in track and handles all-done state', () => {
    const lessons = allLessons(g1);
    const p = emptyProgress('u1', 'g1');
    p.completed[lessons[0].id] = {
      firstCompleted: '2026-12-01',
      lastCompleted: '2026-12-01',
      times: 1,
      bestAccuracy: 90,
    };

    const plan = buildGuidedDayPlan(p, g1, '2026-12-02');
    expect(plan.steps[1].meta.lessonId).toBe(lessons[1].id);
    expect(plan.steps[1].route).toBe(`/lesson/${lessons[1].id}`);
    expect(plan.steps[1].meta.allLessonsDone).toBe(false);

    // Complete all lessons
    for (const l of lessons) {
      p.completed[l.id] = {
        firstCompleted: '2026-12-01',
        lastCompleted: '2026-12-01',
        times: 1,
        bestAccuracy: 100,
      };
    }
    const donePlan = buildGuidedDayPlan(p, g1, '2026-12-02');
    expect(donePlan.steps[1].meta.allLessonsDone).toBe(true);
    expect(donePlan.steps[1].meta.lessonId).toBe(lessons[lessons.length - 1].id);
  });

  it('requires speaking every day, not only on alternate days', () => {
    const p = emptyProgress('u1', 'g1');
    for (const day of ['2026-12-02', '2026-12-03']) {
      expect(buildGuidedDayPlan(p, g1, day).steps.map(s => s.kind)).toContain('speaking');
    }
  });

  it('persists step completion under le:v1:guided:<learnerId>:<day> across reloads', () => {
    const learnerId = 'learner-42';
    const day = '2026-12-02';

    const initial = loadGuidedDay(learnerId, day);
    expect(initial.done).toEqual({
      review: false,
      grammar: false,
      listening: false,
      speaking: false,
      reading: false,
      production: false,
    });

    markGuidedStepDone(learnerId, day, 'review', true, '2026-12-02T09:00:00Z');
    markGuidedStepDone(learnerId, day, 'grammar', true, '2026-12-02T09:10:00Z');

    const raw = window.localStorage.getItem(guidedDayStorageKey(learnerId, day));
    expect(raw).not.toBeNull();

    const reloaded = loadGuidedDay(learnerId, day);
    expect(reloaded.done.review).toBe(true);
    expect(reloaded.done.grammar).toBe(true);
    expect(reloaded.done.listening).toBe(false);

    const plan = buildGuidedDayPlan(emptyProgress(learnerId, 'g1'), g1, day);
    const prog = guidedDayProgress(plan, reloaded);
    expect(prog.completed).toBe(2);
    expect(prog.total).toBe(6);
    expect(prog.percent).toBe(33);
    expect(prog.nextStep?.kind).toBe('listening');
  });
});
