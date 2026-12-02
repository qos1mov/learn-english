/**
 * Staged, A1-first placement scoring (ROADMAP section 4, Phase 2). Pure functions, no React.
 * Order: stage A anchors -> stage B basics -> stage C bands A2..C2, one band at a time.
 * A band opens only after the stage before it (or the band below) passed; the test stops at
 * the first band that does not pass. The result is a conservative recommendation, never mastery.
 */
import {
  ADAPTIVE_BANDS,
  PLACEMENT_VERSION,
  STAGE_A,
  STAGE_B,
  STAGE_C,
  type CefrLevel,
  type PlacementQuestion,
  type PlacementSkill,
} from '../content/placementTest';

/** An option index, or the learner's neutral choices. null / undefined = no answer (timeout). */
export type PlacementAnswer = number | 'dontKnow' | 'skip' | null | undefined;
export type PlacementAnswers = Readonly<Record<string, PlacementAnswer>>;

export const SKILL_LABELS: Record<PlacementSkill, {en: string; uz: string}> = {
  vocab: {en: 'Vocabulary', uz: "So'z boyligi"},
  grammar: {en: 'Grammar', uz: 'Grammatika'},
  reading: {en: 'Reading', uz: "O'qish"},
  listening: {en: 'Listening', uz: 'Tinglab tushunish'},
};

/** Stage A: fewer correct than this stops the test early (absolute beginner). */
export const ANCHOR_STOP_BELOW = 2;
/** Stage A and B each need this many of 5 correct before the next part opens. */
export const STAGE_PASS = 4;
/** Each adaptive band needs at least this many correct answers. */
export const BAND_MIN_CORRECT = 2;

export interface StageEvidence {
  part: 'A' | 'B' | CefrLevel;
  asked: number;
  correct: number;
  passed: boolean;
}

export interface MissedQuestion {
  question: PlacementQuestion;
  answer: PlacementAnswer;
}

export interface PlacementResult {
  version: number;
  /** Recommended starting level (tavsiya etilgan boshlang'ich daraja). */
  recommended: CefrLevel;
  /** True when the evidence says to start from lesson 1 of A1. */
  startFromZero: boolean;
  evidence: StageEvidence[];
  correctCount: number;
  askedCount: number;
  missed: MissedQuestion[];
  /** The test ended before every part could be asked (stopped at a boundary). */
  stoppedEarly: boolean;
}

export function isCorrect(q: PlacementQuestion, a: PlacementAnswer): boolean {
  return typeof a === 'number' && Number.isInteger(a) && a === q.correctIndex;
}

function answered(answers: PlacementAnswers, q: PlacementQuestion): boolean {
  return Object.prototype.hasOwnProperty.call(answers, q.id);
}

function tally(answers: PlacementAnswers, qs: readonly PlacementQuestion[]) {
  let asked = 0;
  let correct = 0;
  for (const q of qs) {
    if (!answered(answers, q)) continue;
    asked += 1;
    if (isCorrect(q, answers[q.id])) correct += 1;
  }
  return {asked, correct, complete: asked === qs.length};
}

function bandItems(band: CefrLevel): PlacementQuestion[] {
  return STAGE_C.filter(q => q.cefr === band);
}

/** The planned walk through the bank given the answers so far: what was asked and what comes next. */
function walk(answers: PlacementAnswers): {next: PlacementQuestion | null; evidence: StageEvidence[]; stoppedEarly: boolean} {
  const evidence: StageEvidence[] = [];

  const a = tally(answers, STAGE_A);
  if (!a.complete) {
    // Stop early inside stage A once passing is impossible below the stop line.
    const remaining = STAGE_A.length - a.asked;
    if (a.correct + remaining < ANCHOR_STOP_BELOW) {
      evidence.push({part: 'A', asked: a.asked, correct: a.correct, passed: false});
      return {next: null, evidence, stoppedEarly: true};
    }
    return {next: STAGE_A.find(q => !answered(answers, q)) ?? null, evidence, stoppedEarly: false};
  }
  const aPassed = a.correct >= STAGE_PASS;
  evidence.push({part: 'A', asked: a.asked, correct: a.correct, passed: aPassed});
  if (a.correct < ANCHOR_STOP_BELOW) return {next: null, evidence, stoppedEarly: true};

  const b = tally(answers, STAGE_B);
  if (!b.complete) return {next: STAGE_B.find(q => !answered(answers, q)) ?? null, evidence, stoppedEarly: false};
  const bPassed = b.correct >= STAGE_PASS;
  evidence.push({part: 'B', asked: b.asked, correct: b.correct, passed: bPassed});
  if (!aPassed || !bPassed) return {next: null, evidence, stoppedEarly: true};

  for (let i = 0; i < ADAPTIVE_BANDS.length; i++) {
    const band = ADAPTIVE_BANDS[i];
    const items = bandItems(band);
    const t = tally(answers, items);
    if (!t.complete) {
      const remaining = items.length - t.asked;
      if (t.correct + remaining < BAND_MIN_CORRECT) {
        evidence.push({part: band, asked: t.asked, correct: t.correct, passed: false});
        return {next: null, evidence, stoppedEarly: i < ADAPTIVE_BANDS.length - 1};
      }
      return {next: items.find(q => !answered(answers, q)) ?? null, evidence, stoppedEarly: false};
    }
    const passed = t.correct >= BAND_MIN_CORRECT;
    evidence.push({part: band, asked: t.asked, correct: t.correct, passed});
    if (!passed) return {next: null, evidence, stoppedEarly: i < ADAPTIVE_BANDS.length - 1};
  }
  return {next: null, evidence, stoppedEarly: false};
}

/** The next question to show, or null when the test is finished. */
export function nextQuestion(answers: PlacementAnswers): PlacementQuestion | null {
  return walk(answers).next;
}

/** How many questions this learner can still be asked at most (for an honest progress line). */
export function maxRemaining(answers: PlacementAnswers): number {
  if (!walk(answers).next) return 0;
  const all = [...STAGE_A, ...STAGE_B, ...STAGE_C];
  return all.filter(q => !answered(answers, q)).length;
}

/**
 * Scores whatever was answered. Recommendation is the highest passed band; anything not
 * clearly passed starts lower. Stage A or B not passed -> A1 from lesson 1.
 */
export function scorePlacement(answers: PlacementAnswers): PlacementResult {
  const {evidence, stoppedEarly} = walk(answers);
  const all = [...STAGE_A, ...STAGE_B, ...STAGE_C];
  const asked = all.filter(q => answered(answers, q));
  const missed = asked.filter(q => !isCorrect(q, answers[q.id])).map(q => ({question: q, answer: answers[q.id]}));

  const a = evidence.find(e => e.part === 'A');
  const b = evidence.find(e => e.part === 'B');
  let recommended: CefrLevel = 'A1';
  let startFromZero = true;
  if (a?.passed && b?.passed) {
    startFromZero = false;
    for (const band of ADAPTIVE_BANDS) {
      const e = evidence.find(x => x.part === band);
      if (e?.passed) recommended = band;
      else break;
    }
  } else if (a?.passed) {
    // Knows the anchors but not the basics: A1, but past the very first survival lessons is not assumed.
    startFromZero = false;
  }

  return {
    version: PLACEMENT_VERSION,
    recommended,
    startFromZero,
    evidence,
    correctCount: asked.length - missed.length,
    askedCount: asked.length,
    missed,
    stoppedEarly,
  };
}

/** Minimal record kept locally: version, recommendation and the raw answers by id. */
export interface PlacementRecord {
  version: number;
  recommended: CefrLevel;
  startFromZero: boolean;
  takenAt: string;
  answers: Record<string, number | 'dontKnow' | 'skip' | null>;
}

export function toRecord(answers: PlacementAnswers, result: PlacementResult, now: Date): PlacementRecord {
  const clean: PlacementRecord['answers'] = {};
  for (const [id, v] of Object.entries(answers)) clean[id] = v === undefined ? null : v;
  return {version: result.version, recommended: result.recommended, startFromZero: result.startFromZero, takenAt: now.toISOString(), answers: clean};
}
