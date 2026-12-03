import {bank} from './store';
import type {WritingKind, WritingStage} from '../lib/writing';

export interface GuidedWordOrder {
  type: 'word-order';
  instructionUz: string;
  /** Scrambled tokens presented to the learner. */
  tokens: string[];
  /** Primary accepted sentence (case/punctuation-normalized when checking). */
  answer: string;
  alternatives?: string[];
}

export interface GuidedGapFill {
  type: 'gap-fill';
  instructionUz: string;
  /** Sentence or short paragraph with `___` placeholders. */
  template: string;
  /** Word bank chips learners can tap or type. */
  choices: string[];
  /** Acceptable answers for each `___` blank in order. */
  answers: string[][];
}

export type GuidedPractice = GuidedWordOrder | GuidedGapFill;

export interface ModelAnswer {
  text: string;
  notesUz: string[];
}

/**
 * Original practice prompts written for this app from A1 beginners to C2 / IELTS Band 9.
 * They are not official IELTS material, and the figures in Task 1 are invented for practice.
 */
export interface WritingTask {
  id: string;
  stage: WritingStage;
  kind: WritingKind;
  title: string;
  titleUz: string;
  prompt: string;
  /** Task 1 only: the data, process steps, or map comparison shown as an accessible table. */
  table?: {caption: string; columns: string[]; rows: (string | number)[][]};
  /** A short hint in Uzbek for planning. */
  tipUz: string;
  /** Short Uzbek explanation of the grammar or structure rule. */
  explanationUz: string;
  /** Original model answer with Uzbek notes explaining why it works. */
  modelAnswer: ModelAnswer;
  /** Guided practice completed before or alongside free writing. */
  guided: GuidedPractice;
  /** Sentence starters that fade out as the learner improves. */
  starters: string[];
  minWords: number;
  maxWords: number;
  targetWords: number;
  minSentences: number;
  maxSentences?: number;
  hasTimer: boolean;
  /** Groups of acceptable words/phrases: at least one from each group should appear. */
  requiredAnyOf?: string[][];
}

export const WRITING_TASKS: WritingTask[] = bank<WritingTask>('writing');

export function writingTask(id: string): WritingTask | undefined {
  return WRITING_TASKS.find(t => t.id === id);
}

export function tasksForStage(stage: WritingStage): WritingTask[] {
  return WRITING_TASKS.filter(t => t.stage === stage);
}
