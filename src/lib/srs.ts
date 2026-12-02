import {addDays, diffDays, type DayKey} from './dates';

/**
 * Adaptive FSRS-inspired spaced repetition with Leitner box compatibility.
 *
 * Box 0 = new, due today. A right answer promotes an item up to MAX_BOX (at most
 * once per day) and schedules the next review using adaptive stability & difficulty.
 * When an item has no prior lapses and is answered with standard 'good' quality
 * on schedule, intervals follow the classic [0, 1, 2, 4, 7, 14, 30] progression.
 * Lapses, early/late reviews, and recall quality ('again' | 'hard' | 'good' | 'easy')
 * dynamically adapt stability and difficulty.
 */
export const INTERVALS = [0, 1, 2, 4, 7, 14, 30] as const;
export const MAX_BOX = INTERVALS.length - 1;
export const COMFORTABLE_BOX = 4;

/** Recall quality rating: 1 = Again (forgot), 2 = Hard, 3 = Good, 4 = Easy. */
export type RecallQuality = 1 | 2 | 3 | 4;

const DEFAULT_DIFFICULTY = 5;
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 10;
const MAX_INTERVAL_DAYS = 60;

export interface ItemState {
  id: string;
  box: number;
  due: DayKey;
  seen: number;
  correct: number;
  wrong: number;
  lastSeen?: DayKey;
  lastPromoted?: DayKey;
  /** FSRS-inspired memory stability in days (optional for backwards compatibility). */
  stability?: number;
  /** FSRS-inspired item difficulty in [1, 10] (optional for backwards compatibility). */
  difficulty?: number;
  /** Number of times the item lapsed after being learned (optional for backwards compatibility). */
  lapses?: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function newItem(id: string, today: DayKey): ItemState {
  return {id, box: 0, due: today, seen: 0, correct: 0, wrong: 0};
}

/**
 * Estimated probability of recall (0..1) on `today` using an FSRS power-law
 * forgetting curve: R(t, S) = (1 + t / (9 * S)) ^ -1.
 */
export function retrievability(s: ItemState, today: DayKey): number {
  if (s.box === 0 && s.seen === 0) return 0;
  const stability = s.stability ?? Math.max(1, INTERVALS[clamp(s.box, 0, MAX_BOX)]);
  const anchor = s.lastSeen ?? s.due;
  const elapsed = Math.max(0, diffDays(anchor, today));
  if (elapsed === 0) return 1;
  return 1 / (1 + elapsed / (9 * stability));
}

function nextIntervalDays(
  prev: ItemState,
  nextBox: number,
  quality: RecallQuality,
  today: DayKey,
  difficulty: number,
  lapses: number,
): number {
  const baseInterval = INTERVALS[nextBox];
  const prevStability = prev.stability ?? Math.max(1, INTERVALS[clamp(prev.box, 0, MAX_BOX)]);

  // Preserve exact Leitner progression for clean 'good' reviews with no lapses
  // when not significantly overdue.
  const overdueDays = prev.lastSeen ? Math.max(0, diffDays(prev.due, today)) : 0;
  if (quality === 3 && lapses === 0 && overdueDays <= 1) {
    return baseInterval;
  }

  // Adaptive FSRS-inspired calculation:
  // - Higher difficulty slows stability growth
  // - Prior lapses apply a penalty so "leech" items are reviewed sooner
  // - Overdue successful recalls boost stability (spacing effect)
  // - Hard (2) dampens growth; Easy (4) accelerates growth
  const difficultyFactor = 1 + (DEFAULT_DIFFICULTY - difficulty) * 0.06; // ~0.70 .. 1.24
  const lapsePenalty = Math.max(0.5, 1 - lapses * 0.12);
  const overdueBonus = overdueDays > 1 ? 1 + Math.min(0.5, overdueDays / Math.max(2, prevStability * 2)) : 1;
  const qualityMultiplier = quality === 2 ? 0.65 : quality === 4 ? 1.45 : 1;

  const adaptive = Math.round(baseInterval * difficultyFactor * lapsePenalty * overdueBonus * qualityMultiplier);
  return clamp(adaptive, 1, MAX_INTERVAL_DAYS);
}

export function grade(s: ItemState, correct: boolean, today: DayKey, quality?: RecallQuality): ItemState {
  const effectiveQuality: RecallQuality = quality ?? (correct ? 3 : 1);
  const isPass = effectiveQuality > 1 && correct;

  const prevDifficulty = s.difficulty ?? DEFAULT_DIFFICULTY;
  const prevLapses = s.lapses ?? 0;

  const next: ItemState = {
    ...s,
    seen: s.seen + 1,
    correct: s.correct + (isPass ? 1 : 0),
    wrong: s.wrong + (isPass ? 0 : 1),
    lastSeen: today,
  };

  if (isPass) {
    if (s.lastPromoted !== today) {
      const step = effectiveQuality === 4 && s.box < MAX_BOX - 1 ? 2 : 1;
      next.box = Math.min(s.box + step, MAX_BOX);
      next.lastPromoted = today;
    }
    const diffDelta = effectiveQuality === 2 ? 0.4 : effectiveQuality === 4 ? -0.6 : -0.15;
    next.difficulty = Number(clamp(prevDifficulty + diffDelta, MIN_DIFFICULTY, MAX_DIFFICULTY).toFixed(2));
    next.lapses = prevLapses;

    const days = nextIntervalDays(s, next.box, effectiveQuality, today, next.difficulty, prevLapses);
    next.stability = days;
    next.due = addDays(today, days);
  } else {
    next.box = s.box === 0 ? 0 : 1;
    next.due = today;
    next.difficulty = Number(clamp(prevDifficulty + 1.1, MIN_DIFFICULTY, MAX_DIFFICULTY).toFixed(2));
    next.lapses = s.box > 0 ? prevLapses + 1 : prevLapses;
    const prevStability = s.stability ?? Math.max(1, INTERVALS[clamp(s.box, 0, MAX_BOX)]);
    next.stability = Number(Math.max(0.5, prevStability * 0.4).toFixed(2));
  }

  return next;
}

export function isDue(s: ItemState, today: DayKey): boolean {
  return s.due <= today;
}

export function dueItems(states: Iterable<ItemState>, today: DayKey, limit = Infinity): ItemState[] {
  return [...states]
    .filter(s => isDue(s, today))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.box - b.box || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)))
    .slice(0, limit);
}

export function isComfortable(s: ItemState | undefined): boolean {
  return !!s && s.box >= COMFORTABLE_BOX;
}

/** Plain-words label for a box, shown next to its marks. */
export function boxLabel(box: number): string {
  if (box >= COMFORTABLE_BOX) return 'Comfortable';
  if (box >= 2) return 'Getting there';
  if (box === 1) return 'Practising';
  return 'New';
}
