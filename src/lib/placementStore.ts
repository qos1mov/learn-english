/**
 * Local, minimal placement record (ROADMAP 4.4): version, recommendation, time, raw answers.
 * Never grants mastery; only the starting point is read back.
 */
import type {PlacementRecord} from './placement';

const key = (learnerId: string) => `le:v1:placement:${learnerId}`;

export function savePlacement(learnerId: string, rec: PlacementRecord): boolean {
  try {
    localStorage.setItem(key(learnerId), JSON.stringify(rec));
    return true;
  } catch {
    return false;
  }
}

export function loadPlacement(learnerId: string): PlacementRecord | null {
  try {
    const raw = localStorage.getItem(key(learnerId));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<PlacementRecord>;
    if (typeof v !== 'object' || v === null || typeof v.version !== 'number' || typeof v.recommended !== 'string') return null;
    return v as PlacementRecord;
  } catch {
    return null;
  }
}
