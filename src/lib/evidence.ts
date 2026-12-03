/** Proof that today's listening / speaking was really done; the Guided Day unlocks "Tugatdim" from it. */
import {SPEAKING_MIN_WORDS} from './speaking';
import type {DayKey} from './dates';
import {readRaw, writeRaw} from '../state/storage';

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
  if ((map[ref] ?? 0) >= amount) return;
  writeRaw(k, JSON.stringify({...map, [ref]: amount}));
}

export const evidenceCount = (learnerId: string, day: DayKey, kind: EvidenceKind): number =>
  Object.values(readMap(key(learnerId, day, kind))).reduce((a, n) => a + (Number(n) || 0), 0);

export const EVIDENCE_NEEDED: Record<EvidenceKind, number> = {listening: 1, speaking: SPEAKING_MIN_WORDS};

export const isEvidenceMet = (learnerId: string, day: DayKey, kind: EvidenceKind): boolean =>
  evidenceCount(learnerId, day, kind) >= EVIDENCE_NEEDED[kind];
