/** Proof that today's listening / speaking was really done; the Guided Day unlocks "Tugatdim" from it. */
import {SPEAKING_MIN_WORDS} from './speaking';
import type {DayKey} from './dates';
import {readRaw, writeRaw} from '../state/storage';
import {readProgress, updateProgress} from '../state/progressBridge';

export type EvidenceKind = 'listening' | 'speaking';

const key = (learnerId: string, day: DayKey, kind: EvidenceKind) => `le:v1:evidence:${learnerId}:${day}:${kind}`;

function readMap(k: string): Record<string, number> {
  try {
    const v: unknown = JSON.parse(readRaw(k) ?? '{}');
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/**
 * Records the best amount for one task (`ref`): checked listening = 1 once every question is answered,
 * speaking = words of the answer. Repeating the same task never adds up, so the total cannot be inflated.
 */
export function recordEvidence(learnerId: string, day: DayKey, kind: EvidenceKind, ref: string, amount: number): void {
  if (!(amount > 0)) return;
  const k = key(learnerId, day, kind);
  const map = readMap(k);
  if ((map[ref] ?? 0) < amount) writeRaw(k, JSON.stringify({...map, [ref]: amount}));
  // Synced too, so the Guided Day step unlocks on the learner's other phone.
  updateProgress(learnerId, p => {
    const dayEv = p.evidence?.[day] ?? {};
    const synced = dayEv[kind] ?? {};
    if ((synced[ref] ?? 0) >= amount) return p;
    return {...p, evidence: {...(p.evidence ?? {}), [day]: {...dayEv, [kind]: {...synced, [ref]: amount}}}};
  });
}

/** Per task, the larger of this phone's and the synced amount. */
function amounts(learnerId: string, day: DayKey, kind: EvidenceKind): Record<string, number> {
  const local = readMap(key(learnerId, day, kind));
  const synced = readProgress(learnerId).evidence?.[day]?.[kind] ?? {};
  const out: Record<string, number> = {};
  for (const ref of new Set([...Object.keys(local), ...Object.keys(synced)])) {
    out[ref] = Math.max(Number(local[ref]) || 0, Number(synced[ref]) || 0);
  }
  return out;
}

export const evidenceCount = (learnerId: string, day: DayKey, kind: EvidenceKind): number =>
  Object.values(amounts(learnerId, day, kind)).reduce((a, n) => a + n, 0);

/** Copies today's evidence saved on this phone only into the synced progress. */
export function migrateEvidence(learnerId: string, day: DayKey): void {
  for (const kind of ['listening', 'speaking'] as const) {
    for (const [ref, n] of Object.entries(readMap(key(learnerId, day, kind)))) recordEvidence(learnerId, day, kind, ref, Number(n) || 0);
  }
}

export const EVIDENCE_NEEDED: Record<EvidenceKind, number> = {listening: 1, speaking: SPEAKING_MIN_WORDS};

export const isEvidenceMet = (learnerId: string, day: DayKey, kind: EvidenceKind): boolean =>
  evidenceCount(learnerId, day, kind) >= EVIDENCE_NEEDED[kind];
