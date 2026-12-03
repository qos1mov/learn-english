import {readyUnits, trackItemIds} from '../content/index';
import type {LevelExam, LevelExamQuestion} from '../content/levelSchema';
import type {Track, Unit} from '../content/types';
import type {LearnerProgress} from '../state/model';
import type {DayKey} from './dates';

/** Minimum average lesson accuracy (80%) required to master a unit and unlock the next. */
export const MASTERY_THRESHOLD = 0.8;

/** Maximum number of items selected for a weekly checkup test. */
export const WEEKLY_TEST_LIMIT = 10;

function normalizeAccuracyRatio(acc: number): number {
  if (!Number.isFinite(acc) || acc <= 0) return 0;
  return acc > 1 ? Math.min(1, acc / 100) : acc;
}

/** Average `bestAccuracy` ratio (0..1) across a unit's lessons (incomplete lessons count as 0). */
export function unitAverageAccuracy(unit: Unit, progress: LearnerProgress): number {
  if (unit.lessons.length === 0) return 0;
  let sum = 0;
  for (const lesson of unit.lessons) {
    const done = progress.completed[lesson.id];
    sum += done ? normalizeAccuracyRatio(done.bestAccuracy) : 0;
  }
  return sum / unit.lessons.length;
}

/**
 * A unit is mastered when all its lessons have been completed and their
 * average `bestAccuracy` is >= MASTERY_THRESHOLD (80%).
 */
export function isUnitMastered(unit: Unit, progress: LearnerProgress): boolean {
  if (unit.lessons.length === 0) return false;
  const allCompleted = unit.lessons.every(l => Boolean(progress.completed[l.id]));
  if (!allCompleted) return false;
  return unitAverageAccuracy(unit, progress) >= MASTERY_THRESHOLD - 1e-9;
}

/**
 * Returns the ordered list of unlocked units in `track`.
 * The first ready unit is always open; each subsequent unit
 * unlocks ONLY when the previous unit is mastered (>= 80% average accuracy).
 */
export function unlockedUnits(track: Track, progress: LearnerProgress): Unit[] {
  const units = readyUnits(track);
  const unlocked: Unit[] = [];

  let chain = true;
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    if (i === 0) {
      unlocked.push(unit);
      continue;
    }
    // A unit opens when every earlier unit is mastered, or when the learner already
    // finished one of its lessons (saved progress never loses access after a reorder).
    chain = chain && isUnitMastered(units[i - 1], progress);
    const started = unit.lessons.some(l => Boolean(progress.completed[l.id]));
    if (chain || started) unlocked.push(unit);
  }

  return unlocked;
}

export interface WeeklyTestItem {
  itemId: string;
  reason: 'mistake' | 'weak' | 'recent';
  wrongCount: number;
  lastSeen?: DayKey;
  box: number;
}

export interface WeeklyTest {
  items: WeeklyTestItem[];
  totalCount: number;
}

/**
 * Selects up to 10 items from recently practised or mistaken items for a weekly checkup.
 * Prioritizes recent mistakes and high-wrong items, then recently practised items.
 */
export function buildWeeklyTest(progress: LearnerProgress, track: Track): WeeklyTest {
  const trackSet = new Set(trackItemIds(track));
  const recentMistakeDates = new Map<string, DayKey>();

  // Walk history from oldest to newest so the newest mistake date wins.
  for (const entry of progress.history) {
    for (const id of entry.mistakes ?? []) {
      recentMistakeDates.set(id, entry.date);
    }
  }

  const candidateIds = new Set<string>([
    ...Object.keys(progress.items),
    ...recentMistakeDates.keys(),
  ]);

  const candidates: WeeklyTestItem[] = [];
  for (const id of candidateIds) {
    const state = progress.items[id];
    const mistakeDate = recentMistakeDates.get(id);
    const wrongCount = state?.wrong ?? (mistakeDate ? 1 : 0);
    const seen = state?.seen ?? 0;
    const lastSeen = state?.lastSeen ?? mistakeDate;

    // Skip items never seen and never mistaken, unless no state exists.
    if (seen === 0 && wrongCount === 0 && !mistakeDate) continue;
    // If track has items, prefer items belonging to track or already in learner's bank.
    if (!state && !trackSet.has(id) && !mistakeDate) continue;

    const reason: WeeklyTestItem['reason'] =
      mistakeDate ? 'mistake' : wrongCount > 0 ? 'weak' : 'recent';

    candidates.push({
      itemId: id,
      reason,
      wrongCount,
      lastSeen,
      box: state?.box ?? 0,
    });
  }

  const reasonPriority: Record<WeeklyTestItem['reason'], number> = {
    mistake: 0,
    weak: 1,
    recent: 2,
  };

  candidates.sort((a, b) => {
    const pDiff = reasonPriority[a.reason] - reasonPriority[b.reason];
    if (pDiff !== 0) return pDiff;
    if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
    const dateA = a.lastSeen ?? '';
    const dateB = b.lastSeen ?? '';
    if (dateB !== dateA) return dateB.localeCompare(dateA);
    if (a.box !== b.box) return a.box - b.box;
    return a.itemId.localeCompare(b.itemId);
  });

  const items = candidates.slice(0, WEEKLY_TEST_LIMIT);
  return {
    items,
    totalCount: items.length,
  };
}

export interface MissedExamQuestion {
  question: LevelExamQuestion;
  questionIndex: number;
  chosenIndex: number | null;
  correctIndex: number;
  explanationUz: string;
}

export interface LevelExamResult {
  scorePercent: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  missed: MissedExamQuestion[];
}

export type ExamAnswers =
  | readonly (number | null | undefined)[]
  | Record<string, number | null | undefined>;

function readChosenIndex(answers: ExamAnswers, q: LevelExamQuestion, idx: number): number | null {
  const raw = Array.isArray(answers) ? answers[idx] : (answers as Record<string, number | null | undefined>)[q.id];
  return typeof raw === 'number' && Number.isInteger(raw) ? raw : null;
}

/**
 * Grades a CEFR Level Exam against `exam.passMark` (80%).
 */
export function gradeLevelExam(exam: LevelExam, answers: ExamAnswers): LevelExamResult {
  const totalCount = exam.questions.length;
  let correctCount = 0;
  const missed: MissedExamQuestion[] = [];

  exam.questions.forEach((question, questionIndex) => {
    const chosenIndex = readChosenIndex(answers, question, questionIndex);
    if (chosenIndex === question.correctIndex) {
      correctCount++;
    } else {
      missed.push({
        question,
        questionIndex,
        chosenIndex,
        correctIndex: question.correctIndex,
        explanationUz: question.explanationUz,
      });
    }
  });

  const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const passed = totalCount > 0 && scorePercent >= exam.passMark;

  return {
    scorePercent,
    passed,
    correctCount,
    totalCount,
    missed,
  };
}
