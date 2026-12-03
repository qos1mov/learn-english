import type {GrammarRole, Track} from './types';

export type LevelId = 'a1' | 'a2' | 'b1' | 'b2' | 'c1' | 'c2';
export const LEVEL_IDS: readonly LevelId[] = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export type RawWord = [en: string, uz: string, picture?: string | null, role?: GrammarRole | null, example?: string | null, audio?: string | null];
export type RawVerb =
  | [v1: string, uz: string, kind: 'r', v2?: string | null, picture?: string | null]
  | [v1: string, uz: string, kind: 'i', v2: string, v3: string, picture?: string | null];
export type RawEx =
  | ['pick' | 'listen' | 'type' | 'card', string]
  | ['verb', string, 'v2' | 'v3']
  | ['build', string, {extra?: string; prompt?: string; audio?: boolean}?]
  | ['gap', string, string, string[], string?]
  | ['hear', string, string, string, string[]];

export interface RawLesson {
  id: string;
  title: string;
  minutes: number;
  newItems: string[];
  sentenceGoal?: 'present' | 'past';
  formula?: {title: string; parts: string; examples: string[]; rows?: string[]; joiner?: string; note?: string};
  exercises: RawEx[];
}

export interface RawUnit {
  id: string;
  title: string;
  role: GrammarRole;
  level?: string;
  description?: string;
  explanationUz?: string;
  status?: 'ready' | 'coming-soon';
  lessons: RawLesson[];
}

export interface LevelSyllabus {
  grammar: string[];
  vocabularyTopics: string[];
  skills: string[];
  summaryUz?: string;
}

export interface LevelReadingQuestion {
  id: string;
  type: 'tfng' | 'mcq' | 'gap';
  prompt: string;
  options?: string[];
  answer: string;
  evidenceParagraphId: string;
  evidenceQuote: string;
  explanationUz: string;
}

export interface LevelReadingTask {
  id: string;
  title: string;
  paragraphs: {id: string; text: string}[];
  questions: LevelReadingQuestion[];
}

export interface LevelListeningQuestion {
  id: string;
  type: 'mcq' | 'gap';
  prompt: string;
  options?: string[];
  answer: string;
  transcriptLineIndex: number;
  explanationUz: string;
}

export interface LevelListeningTask {
  id: string;
  title: string;
  transcript: {speaker: string; text: string}[];
  questions: LevelListeningQuestion[];
}

export interface LevelSpeakingTask {
  id: string;
  part: 1 | 2 | 3;
  prompt: string;
  bullets?: string[];
  tipUz: string;
  sampleAnswer: string;
}

export interface LevelWritingTask {
  id: string;
  title: string;
  prompt: string;
  minWords: number;
  tipUz: string;
  sampleOutlineUz: string[];
}

/** A1+ pronunciation and alphabet drill (ROADMAP 5.2): listen, repeat, then one check question. */
export interface LevelPronunciationDrill {
  id: string;
  kind: 'minimal-pair' | 'letter-names' | 'word-stress' | 'silent-letter';
  title: string;
  explanationUz: string;
  /** English words or letters to hear and repeat; each gets a clip. */
  items: string[];
  check: {prompt: string; audioText: string; options: string[]; answer: string; explanationUz: string};
}

export interface LevelExamQuestion {
  id: string;
  skill: 'grammar' | 'vocab' | 'reading' | 'listening';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanationUz: string;
}

/** Unit check or final integrated level assessment (ROADMAP 5.2). Reuses the exam question type. */
export interface LevelCheckpoint {
  id: string;
  kind: 'unit' | 'final';
  title: string;
  /** Units this checkpoint covers (ids from units[]). */
  unitIds: string[];
  /** Guided day the checkpoint is offered on (7, 14, 21, 30). */
  day: number;
  passMark: 80;
  questions: LevelExamQuestion[];
}

export interface LevelExam {
  passMark: 80;
  questions: LevelExamQuestion[];
}

export interface LevelContent {
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  /** Headwords deliberately re-introduced from a lower level with a new sense. */
  reentries?: {headword: string; from: string; reasonUz: string}[];
  syllabus: LevelSyllabus;
  words: RawWord[];
  verbs: RawVerb[];
  units: RawUnit[];
  reading: LevelReadingTask[];
  listening: LevelListeningTask[];
  speaking: LevelSpeakingTask[];
  writing: LevelWritingTask[];
  pronunciation?: LevelPronunciationDrill[];
  checkpoints?: LevelCheckpoint[];
  exam: LevelExam;
}

export interface RawCurriculum {
  track: Omit<Track, 'units'>;
  words: RawWord[];
  verbs: RawVerb[];
  units: RawUnit[];
}

/** Lazily loads a single CEFR level's full content (skills + exam) so initial page load stays fast. */
export async function loadLevelContent(level: LevelId): Promise<LevelContent> {
  switch (level) {
    case 'a1':
      return (await import('./levels/a1.json')).default as unknown as LevelContent;
    case 'a2':
      return (await import('./levels/a2.json')).default as unknown as LevelContent;
    case 'b1':
      return (await import('./levels/b1.json')).default as unknown as LevelContent;
    case 'b2':
      return (await import('./levels/b2.json')).default as unknown as LevelContent;
    case 'c1':
      return (await import('./levels/c1.json')).default as unknown as LevelContent;
    case 'c2':
      return (await import('./levels/c2.json')).default as unknown as LevelContent;
  }
}
