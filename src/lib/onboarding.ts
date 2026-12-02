/**
 * The learner's first-run choice (ROADMAP section 3): start from zero or take the placement test.
 * Stored locally per learner so a reload or a returning visit goes straight to Home.
 */
import {readJSON, writeJSON} from '../state/storage';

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

export function loadOnboarding(learnerId: string): OnboardingRecord | null {
  return readJSON<OnboardingRecord | null>(onboardingKey(learnerId), null, isRecord);
}

export function saveOnboarding(learnerId: string, choice: StartChoice, now = new Date()): OnboardingRecord {
  const rec: OnboardingRecord = {version: 1, choice, at: now.toISOString()};
  writeJSON(onboardingKey(learnerId), rec);
  return rec;
}

/** A learner needs the first-run choice only with no saved choice and no finished lesson. */
export function needsOnboarding(learnerId: string, completedLessons: number): boolean {
  return completedLessons === 0 && loadOnboarding(learnerId) === null;
}
