/**
 * Lets plain modules (onboarding, placement, Guided Day, evidence, device settings) keep their data
 * in the learner's synced progress document, so it reaches Supabase like lessons and words do.
 *
 * With a mounted ProgressProvider, reads see its latest copy and writes go through its commit (saved
 * locally, then pushed). Without one (tests, a module used before the app mounts) the local copy in
 * localStorage is read and written directly and marked for upload.
 */
import type {TrackId} from '../content/types';
import {KEYS, readJSON, writeJSON, writeRaw} from './storage';
import {emptyProgress, isLearnerProgress, normalizeProgress, type LearnerProgress} from './model';

export interface ProgressBridge {
  get: (learnerId: string) => LearnerProgress;
  commit: (next: LearnerProgress) => void;
}

let bridge: ProgressBridge | null = null;

/** ProgressProvider registers itself; returns the unregister function. */
export function setProgressBridge(b: ProgressBridge): () => void {
  bridge = b;
  return () => {
    if (bridge === b) bridge = null;
  };
}

/** This phone's saved copy of one learner's progress. */
export function loadLearner(learnerId: string, trackId: TrackId): LearnerProgress {
  const fallback = emptyProgress(learnerId, trackId);
  const p = readJSON(KEYS.learner(learnerId), fallback, isLearnerProgress);
  if (p.learnerId !== learnerId) return fallback;
  const normalized = normalizeProgress(p);
  return normalized.trackId === trackId ? normalized : {...normalized, trackId};
}

export function readProgress(learnerId: string): LearnerProgress {
  return bridge ? bridge.get(learnerId) : loadLearner(learnerId, 'g1');
}

/** Applies `fn` to the learner's progress and saves it (and queues the upload). A no-op change saves nothing. */
export function updateProgress(learnerId: string, fn: (p: LearnerProgress) => LearnerProgress): void {
  if (!learnerId) return;
  const base = readProgress(learnerId);
  const changed = fn(base);
  if (changed === base) return;
  const next = {...changed, updatedAt: new Date().toISOString()};
  if (bridge) {
    bridge.commit(next);
    return;
  }
  writeJSON(KEYS.learner(learnerId), next);
  writeRaw(KEYS.outbox(learnerId), '1');
}
