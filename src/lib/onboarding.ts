/**
 * The learner's first-run choice (ROADMAP section 3): start from zero or take the placement test.
 * Kept in the synced progress (so another phone skips it too) and in a local copy per learner.
 */
import {readJSON, writeJSON} from '../state/storage';
import {readProgress, updateProgress} from '../state/progressBridge';

export type StartChoice = 'zero' | 'placement';

export interface OnboardingRecord {
  version: 1;
  choice: StartChoice;
  at: string;
}

export const onboardingKey = (learnerId: string) => `le:v1:onboarding:${learnerId}`;

const isRecord = (v: unknown): v is OnboardingRecord | null => {
  if (v === null) return true;
  const o = v as OnboardingRecord;
  return Boolean(o && o.version === 1 && (o.choice === 'zero' || o.choice === 'placement') && typeof o.at === 'string');
};

function localOnboarding(learnerId: string): OnboardingRecord | null {
  return readJSON<OnboardingRecord | null>(onboardingKey(learnerId), null, isRecord);
}

/** The synced choice, or this phone's own one (saved before syncing existed). */
export function loadOnboarding(learnerId: string): OnboardingRecord | null {
  const synced = readProgress(learnerId).onboarding;
  if (synced && isRecord(synced)) return synced;
  return localOnboarding(learnerId);
}

export function saveOnboarding(learnerId: string, choice: StartChoice, now = new Date()): OnboardingRecord {
  const rec: OnboardingRecord = {version: 1, choice, at: now.toISOString()};
  writeJSON(onboardingKey(learnerId), rec);
  updateProgress(learnerId, p => ({...p, onboarding: rec}));
  return rec;
}

/** Copies a choice saved on this phone only into the synced progress (once). */
export function migrateOnboarding(learnerId: string): void {
  const local = localOnboarding(learnerId);
  if (local && !readProgress(learnerId).onboarding) updateProgress(learnerId, p => ({...p, onboarding: local}));
}

/** A learner needs the first-run choice only with no saved choice and no finished lesson. */
export function needsOnboarding(learnerId: string, completedLessons: number): boolean {
  return completedLessons === 0 && loadOnboarding(learnerId) === null;
}
