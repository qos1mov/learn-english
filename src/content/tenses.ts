import {bank, constant} from './store';
import type {TrackId} from './types';

export type TenseId = 'present-simple' | 'past-simple';
export type FormId = 'positive' | 'negative' | 'question';
/** A place in the sentence. `mid` is a frequency adverb (usually…), `aux` is do/does/did. */
export type SlotId = 'aux' | 'subject' | 'mid' | 'verb' | 'object' | 'time';

export interface TenseForm {
  /** Slots in the order they are said. */
  slots: SlotId[];
  /** The formula shown on the bar, e.g. "S + V1(s) + O + time". */
  formula: string;
  examples: string[];
}

export interface Tense {
  id: TenseId;
  name: string;
  /** The unit that teaches it, per track: the lab tense unlocks once a lesson of it is done. */
  unitIds: Record<TrackId, string>;
  forms: Record<FormId, TenseForm>;
  rules: string[];
}

export const TENSES: Tense[] = bank<Tense>('tenses');

export function getTense(id: TenseId): Tense {
  return TENSES.find(t => t.id === id)!;
}

export function formsFor(_trackId: TrackId): FormId[] {
  return ['positive', 'negative', 'question'];
}

export const FORM_NAMES: Record<FormId, string> = constant<Record<FormId, string>>('FORM_NAMES');

export const SLOT_LABELS: Record<SlotId, string> = constant<Record<SlotId, string>>('SLOT_LABELS');
