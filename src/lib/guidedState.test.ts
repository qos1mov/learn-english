import {beforeEach, describe, expect, it, vi} from 'vitest';
import {guidedDayStorageKey} from './guidedDay';
import {
  completeGuidedStep,
  emptyGuidedState,
  isDayComplete,
  loadGuidedState,
  mergeGuidedStates,
  migrateGuidedDay,
  stepKey,
  subscribeGuidedDay,
} from './guidedState';
import {_resetStorageForTests} from '../state/storage';

const L = 'learner-7';
const D = '2026-12-03';

describe('guidedState v2', () => {
  beforeEach(() => {
    window.localStorage.clear();
    _resetStorageForTests();
  });

  it('first session starts at step 0 with nothing done', () => {
    const s = loadGuidedState(L, D);
    expect(s.version).toBe(2);
    expect(s.currentStep).toBe(0);
    expect(s.doneSteps).toEqual([]);
    expect(s.timezone.length).toBeGreaterThan(0);
  });

  it('a partial session resumes at the exact next step after reload', () => {
    completeGuidedStep(L, D, 'review', '2026-12-03T08:00:00Z');
    completeGuidedStep(L, D, 'grammar', '2026-12-03T08:10:00Z');
    const reloaded = loadGuidedState(L, D);
    expect(reloaded.currentStep).toBe(2);
    expect(reloaded.steps[reloaded.currentStep]).toBe('listening');
  });

  it('a double tap writes the step once', () => {
    const first = completeGuidedStep(L, D, 'review');
    const second = completeGuidedStep(L, D, 'review');
    expect(first.changed).toBe(true);
    expect(second.changed).toBe(false);
    expect(loadGuidedState(L, D).doneSteps).toEqual([stepKey(D, 'review')]);
  });

  it('a record saved before speaking existed is not complete until speaking is done', () => {
    const old = ['review', 'grammar', 'listening', 'reading', 'production'] as const;
    window.localStorage.setItem(
      guidedDayStorageKey(L, D),
      JSON.stringify({...emptyGuidedState(L, D), planVersion: 1, steps: old, doneSteps: old.map(k => stepKey(D, k)), currentStep: 5}),
    );
    const s = loadGuidedState(L, D);
    expect(isDayComplete(s)).toBe(false);
    expect(s.steps[s.currentStep]).toBe('speaking');
    expect(s.doneSteps).toHaveLength(5);
  });

  it('the day is complete after all six steps', () => {
    for (const k of ['review', 'grammar', 'listening', 'speaking', 'reading', 'production'] as const) completeGuidedStep(L, D, k);
    expect(isDayComplete(loadGuidedState(L, D))).toBe(true);
  });

  it('migrates a version 1 record without losing done steps', () => {
    window.localStorage.setItem(
      guidedDayStorageKey(L, D),
      JSON.stringify({
        version: 1,
        learnerId: L,
        day: D,
        done: {review: true, grammar: true, listening: false, reading: false, production: false},
        updatedAt: '2026-12-03T07:00:00Z',
      }),
    );
    const s = loadGuidedState(L, D);
    expect(s.version).toBe(2);
    expect(s.doneSteps).toEqual([stepKey(D, 'review'), stepKey(D, 'grammar')]);
    expect(s.currentStep).toBe(2);
  });

  it('a new day starts fresh, and another learner or day is ignored', () => {
    completeGuidedStep(L, D, 'review');
    expect(loadGuidedState(L, '2026-12-04').doneSteps).toEqual([]);
    expect(migrateGuidedDay(emptyGuidedState('someone-else', D), L, D)).toBeNull();
    expect(migrateGuidedDay(emptyGuidedState(L, '2026-12-01'), L, D)).toBeNull();
  });

  it('corrupt storage falls back to an empty state', () => {
    window.localStorage.setItem(guidedDayStorageKey(L, D), '{not json');
    expect(loadGuidedState(L, D).currentStep).toBe(0);
  });

  it('merge keeps done steps from both copies without duplicates', () => {
    const a = {...emptyGuidedState(L, D), doneSteps: [stepKey(D, 'review')], updatedAt: '1'};
    const b = {...emptyGuidedState(L, D), doneSteps: [stepKey(D, 'grammar'), stepKey(D, 'review')], updatedAt: '2'};
    const m = mergeGuidedStates(a, b);
    expect([...m.doneSteps].sort()).toEqual([stepKey(D, 'grammar'), stepKey(D, 'review')].sort());
    expect(m.currentStep).toBe(2);
    expect(m.updatedAt).toBe('2');
  });

  it('another tab writing the same day notifies once with the merged state, until unsubscribed', () => {
    const seen = vi.fn();
    const off = subscribeGuidedDay(L, D, seen);
    const remote = {...emptyGuidedState(L, D), doneSteps: [stepKey(D, 'review')], currentStep: 1, updatedAt: '2026-12-03T09:00:00Z'};
    const value = JSON.stringify(remote);
    window.localStorage.setItem(guidedDayStorageKey(L, D), value);
    window.dispatchEvent(new StorageEvent('storage', {key: guidedDayStorageKey(L, D), newValue: value}));
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen.mock.calls[0][0].currentStep).toBe(1);
    window.dispatchEvent(new StorageEvent('storage', {key: 'le:v1:other', newValue: value}));
    expect(seen).toHaveBeenCalledTimes(1);
    off();
    window.dispatchEvent(new StorageEvent('storage', {key: guidedDayStorageKey(L, D), newValue: value}));
    expect(seen).toHaveBeenCalledTimes(1);
  });
});
