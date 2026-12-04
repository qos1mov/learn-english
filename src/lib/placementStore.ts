/**
 * Minimal placement record (ROADMAP 4.4): version, recommendation, time, raw answers.
 * Never grants mastery; only the starting point is read back. Kept in the synced progress and
 * in a local copy per learner.
 */
import type {PlacementRecord} from './placement';
import {readProgress, updateProgress} from '../state/progressBridge';

const key = (learnerId: string) => `le:v1:placement:${learnerId}`;

function isPlacement(v: unknown): v is PlacementRecord {
  const o = v as Partial<PlacementRecord> | null;
  return Boolean(o && typeof o === 'object' && typeof o.version === 'number' && typeof o.recommended === 'string' && typeof o.takenAt === 'string');
}

function localPlacement(learnerId: string): PlacementRecord | null {
  try {
    const raw = localStorage.getItem(key(learnerId));
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    return isPlacement(v) ? v : null;
  } catch {
    return null;
  }
}

export function savePlacement(learnerId: string, rec: PlacementRecord): boolean {
  updateProgress(learnerId, p => ({...p, placement: rec}));
  try {
    localStorage.setItem(key(learnerId), JSON.stringify(rec));
    return true;
  } catch {
    return false;
  }
}

/** The newest of the synced result and this phone's own copy. */
export function loadPlacement(learnerId: string): PlacementRecord | null {
  const synced = readProgress(learnerId).placement;
  const s = isPlacement(synced) ? synced : null;
  const l = localPlacement(learnerId);
  if (!s || !l) return s ?? l;
  return l.takenAt > s.takenAt ? l : s;
}

/** Copies a result saved on this phone only into the synced progress (once, or when newer). */
export function migratePlacement(learnerId: string): void {
  const l = localPlacement(learnerId);
  if (!l) return;
  const synced = readProgress(learnerId).placement;
  if (!isPlacement(synced) || l.takenAt > synced.takenAt) updateProgress(learnerId, p => ({...p, placement: l}));
}
