/**
 * Staged, A1-first placement bank (ROADMAP section 4, Phase 2).
 * Stage A: A1 anchors with Uzbek instructions. Stage B: A1/A2 basics.
 * Stage C: adaptive bands A2 -> C2; a band opens only after the band below passes.
 * Items in stage C were reviewed in the earlier IELTS diagnostic; A/B items are new.
 */
import {bank, constant} from './store';

export type PlacementSkill = 'vocab' | 'grammar' | 'reading' | 'listening';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type PlacementStage = 'A' | 'B' | 'C';

export interface PlacementQuestion {
  id: string;
  stage: PlacementStage;
  skill: PlacementSkill;
  cefr: CefrLevel;
  /** Uzbek instruction shown above the question (always present on stages A and B). */
  instructionUz?: string;
  /** Optional English text played as audio; the question text is shown only when sound is unavailable. */
  audioText?: string;
  /** Optional short reading passage or spoken transcript shown above the question. */
  passage?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationUz: string;
}

export const PLACEMENT_VERSION = constant<number>('PLACEMENT_VERSION');

export const STAGE_A: readonly PlacementQuestion[] = bank<PlacementQuestion>('placement-a');
export const STAGE_B: readonly PlacementQuestion[] = bank<PlacementQuestion>('placement-b');
export const STAGE_C: readonly PlacementQuestion[] = bank<PlacementQuestion>('placement-c');

export const ADAPTIVE_BANDS: readonly CefrLevel[] = constant<CefrLevel[]>('ADAPTIVE_BANDS');

/** Every placement item, in stage order. */
export const PLACEMENT_QUESTIONS: readonly PlacementQuestion[] = [...STAGE_A, ...STAGE_B, ...STAGE_C];
