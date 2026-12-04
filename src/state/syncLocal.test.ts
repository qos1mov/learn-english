import {KEYS, _resetStorageForTests} from './storage';
import {emptyProgress, type LearnerProgress} from './model';
import {mergeProgress} from './merge';
import {loadLearner} from './progressBridge';
import {loadOnboarding, saveOnboarding} from '../lib/onboarding';
import {loadPlacement, savePlacement} from '../lib/placementStore';
import {completeGuidedStep, loadGuidedState, stepKey} from '../lib/guidedState';
import {evidenceCount, recordEvidence} from '../lib/evidence';
import {migrateLocalToProgress, applySyncedSettings} from './syncLocal';
import {getColorMode, setColorMode} from './colorMode';
import {_resetSessionsForTests, setLearnerSession} from './session';
import type {PlacementRecord} from '../lib/placement';

const ID = 'u-sync';
const DAY = '2026-12-04';
const placement = (takenAt: string, recommended = 'a2'): PlacementRecord => ({version: 1, recommended: recommended as PlacementRecord['recommended'], startFromZero: false, takenAt, answers: {q1: 2}});

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
});

/** Another phone: only the synced progress, no local keys. */
function newPhoneWith(doc: LearnerProgress) {
  localStorage.clear();
  _resetStorageForTests();
  localStorage.setItem(KEYS.learner(ID), JSON.stringify(doc));
}

describe('everything the learner did is in the synced progress (Supabase), not only this browser', () => {
  it('first-run choice, placement, Guided Day steps and evidence are saved into the progress', () => {
    saveOnboarding(ID, 'placement', new Date('2026-12-01T10:00:00Z'));
    savePlacement(ID, placement('2026-12-01T10:05:00.000Z'));
    completeGuidedStep(ID, DAY, 'review');
    recordEvidence(ID, DAY, 'speaking', 'p1', 40);

    const doc = loadLearner(ID, 'g1');
    expect(doc.onboarding?.choice).toBe('placement');
    expect(doc.placement?.recommended).toBe('a2');
    expect(doc.guided?.[DAY]?.doneSteps).toEqual([stepKey(DAY, 'review')]);
    expect(doc.evidence?.[DAY]?.speaking).toEqual({p1: 40});
    expect(localStorage.getItem(KEYS.outbox(ID))).toBe('1');

    // A new phone that only has the server copy sees all of it.
    newPhoneWith(doc);
    expect(loadOnboarding(ID)?.choice).toBe('placement');
    expect(loadPlacement(ID)?.recommended).toBe('a2');
    expect(loadGuidedState(ID, DAY).currentStep).toBe(1);
    expect(evidenceCount(ID, DAY, 'speaking')).toBe(40);
  });

  it('two phones merge: first choice, newest placement, every done step, the larger evidence', () => {
    const a: LearnerProgress = {
      ...emptyProgress(ID, 'g1'),
      onboarding: {version: 1, choice: 'zero', at: '2026-12-01T00:00:00.000Z'},
      placement: placement('2026-12-01T00:00:00.000Z', 'a1'),
      guided: {[DAY]: {...loadGuidedState(ID, DAY), doneSteps: [stepKey(DAY, 'review')]}},
      evidence: {[DAY]: {speaking: {p1: 20}}},
      settings: {hint: 'uz', colorMode: 'dark'},
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const b: LearnerProgress = {
      ...emptyProgress(ID, 'g1'),
      onboarding: {version: 1, choice: 'placement', at: '2026-12-02T00:00:00.000Z'},
      placement: placement('2026-12-03T00:00:00.000Z', 'b1'),
      guided: {[DAY]: {...loadGuidedState(ID, DAY), doneSteps: [stepKey(DAY, 'grammar')]}},
      evidence: {[DAY]: {speaking: {p1: 35}, listening: {s1: 1}}},
      settings: {hint: 'none'},
      updatedAt: '2026-12-02T00:00:00.000Z',
    };
    const m = mergeProgress(a, b);
    expect(mergeProgress(b, a).guided).toEqual(m.guided);
    expect(m.onboarding?.choice).toBe('zero');
    expect(m.placement?.recommended).toBe('b1');
    expect(m.guided?.[DAY]?.doneSteps.sort()).toEqual([stepKey(DAY, 'grammar'), stepKey(DAY, 'review')].sort());
    expect(m.evidence?.[DAY]).toEqual({speaking: {p1: 35}, listening: {s1: 1}});
    // Newer copy's settings win, but the dark mode chosen only on the older phone is kept.
    expect(m.settings).toEqual({hint: 'none', colorMode: 'dark'});
  });

  it('data an older version kept only in this browser is copied into the progress at login', () => {
    localStorage.setItem(`le:v1:onboarding:${ID}`, JSON.stringify({version: 1, choice: 'zero', at: '2026-11-01T00:00:00.000Z'}));
    localStorage.setItem(`le:v1:placement:${ID}`, JSON.stringify(placement('2026-11-01T00:00:00.000Z', 'b2')));
    localStorage.setItem(`le:v1:guided:${ID}:${DAY}`, JSON.stringify({version: 1, learnerId: ID, day: DAY, done: {review: true, grammar: true, listening: false, speaking: false, reading: false, production: false}, updatedAt: 'x'}));
    localStorage.setItem(`le:v1:evidence:${ID}:${DAY}:listening`, JSON.stringify({s1: 1}));
    localStorage.setItem(KEYS.colorMode, 'dark');

    migrateLocalToProgress(ID, DAY);
    const doc = loadLearner(ID, 'g1');
    expect(doc.onboarding?.choice).toBe('zero');
    expect(doc.placement?.recommended).toBe('b2');
    expect(doc.guided?.[DAY]?.doneSteps).toHaveLength(2);
    expect(doc.evidence?.[DAY]?.listening).toEqual({s1: 1});
    expect(doc.settings.colorMode).toBe('dark');
  });

  it('light/dark chosen while logged in is synced, and a synced choice applies on this phone', () => {
    setLearnerSession({token: 't', userId: ID, email: 'a@b.c', displayName: 'A', trackId: 'g1', expiresAt: '2999-01-01T00:00:00.000Z'});
    setColorMode('dark');
    expect(loadLearner(ID, 'g1').settings.colorMode).toBe('dark');
    applySyncedSettings({colorMode: 'light'});
    expect(getColorMode()).toBe('light');
  });
});
