/**
 * IELTS gate (ROADMAP Phase 7, design direction): IELTS task practice and any band figure
 * are shown only from B2 upward. Below B2 the learner is sent to the level exercises instead.
 * Band figures, where shown, are estimates and never official scores.
 */
import type {LevelId} from '../content/levelSchema';

export const IELTS_MIN_LEVEL: LevelId = 'b2';
const ORDER: readonly LevelId[] = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export function ieltsUnlocked(level: LevelId): boolean {
  return ORDER.indexOf(level) >= ORDER.indexOf(IELTS_MIN_LEVEL);
}

/** Uzbek copy for the locked state; no band numbers, no official-score wording. */
export const IELTS_LOCKED_COPY = {
  title: 'IELTS mashqlari B2 darajasidan ochiladi',
  body: "Hozir sizga mos daraja mashqlari bilan davom eting. IELTS topshiriqlari B2 darajasiga yetganingizda ochiladi.",
  action: 'Daraja mashqlariga o\u2018tish',
} as const;

/** Label for any score shown at B2+: an estimate, never an official result. */
export const ESTIMATE_LABEL = 'Taxminiy baho, rasmiy IELTS bali emas';
