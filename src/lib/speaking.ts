
export type SpeakingPart = 'part1' | 'part2' | 'part3';
export type SpeakingCriterionKey = 'fluency' | 'lexical' | 'grammar' | 'pronunciation';

export const SPEAKING_CRITERIA: readonly SpeakingCriterionKey[] = ['fluency', 'lexical', 'grammar', 'pronunciation'];

export interface SpeakingCriterionFeedback {
  band: number;
  summary: string;
  summaryUz?: string;
  tip: string;
}

export interface SpeakingFeedback {
  criteria: Record<SpeakingCriterionKey, SpeakingCriterionFeedback>;
  overall: number;
  band9SampleAnswer: string;
  nextSteps: string[];
  model: string;
  estimate: true;
}

export interface SpeakingAttempt {
  id: string;
  promptId: string;
  part: SpeakingPart;
  transcript: string;
  words: number;
  durationSec: number;
  wpm: number;
  submittedAt: string;
  feedback: SpeakingFeedback;
}

export const SPEAKING_MIN_WORDS = 15;
export const SPEAKING_MAX_WORDS = 800;
export const SPEAKING_MAX_CHARS = 8000;
export const PART2_PREP_SEC = 60;
export const PART2_SPEAK_SEC = 120;

/** Words as IELTS examiners count them: hyphenated and apostrophe forms are one word, numbers count. */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

/** Words per minute; returns 0 when duration or word count is non-positive. */
export function wordsPerMinute(words: number, durationSec: number): number {
  if (!Number.isFinite(words) || !Number.isFinite(durationSec) || words <= 0 || durationSec <= 0) return 0;
  return Math.round((words / durationSec) * 60);
}

/** Human-readable pace label for speaking practice. */
export function paceLabel(wpm: number): string {
  if (wpm <= 0) return 'No pace yet';
  if (wpm < 95) return 'Slow / deliberate';
  if (wpm <= 155) return 'Natural IELTS pace';
  return 'Fast';
}

export function canSubmitSpeaking(text: string): boolean {
  const n = countWords(text);
  return n >= SPEAKING_MIN_WORDS && n <= SPEAKING_MAX_WORDS;
}

/** 125 -> "02:05" */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function isSpeakingCriterion(v: unknown): v is SpeakingCriterionFeedback {
  return (
    isObj(v) &&
    typeof v.band === 'number' &&
    v.band >= 0 &&
    v.band <= 9 &&
    Number.isInteger(v.band * 2) &&
    typeof v.summary === 'string' &&
    (v.summaryUz === undefined || typeof v.summaryUz === 'string') &&
    typeof v.tip === 'string'
  );
}

export function isSpeakingFeedback(v: unknown): v is SpeakingFeedback {
  if (!isObj(v) || !isObj(v.criteria) || v.estimate !== true || typeof v.model !== 'string') return false;
  const c = v.criteria;
  return (
    isSpeakingCriterion(c.fluency) &&
    isSpeakingCriterion(c.lexical) &&
    isSpeakingCriterion(c.grammar) &&
    isSpeakingCriterion(c.pronunciation) &&
    typeof v.overall === 'number' &&
    v.overall >= 0 &&
    v.overall <= 9 &&
    typeof v.band9SampleAnswer === 'string' &&
    v.band9SampleAnswer.trim().length > 0 &&
    Array.isArray(v.nextSteps) &&
    v.nextSteps.every(s => typeof s === 'string')
  );
}
