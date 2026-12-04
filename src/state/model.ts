import type {HintLang, Lesson, TrackId} from '../content/types';
import {grade, newItem, type ItemState} from '../lib/srs';
import {emptyStreak, recordActivity, type StreakState} from '../lib/streak';
import type {SessionSummary} from '../lib/session';
import {xpFor} from '../lib/xp';
import {isValidDayKey, type DayKey} from '../lib/dates';
import {emptyDailyActivity, isTooFastAnswer, normalizeActivity, type DailyActivity} from '../lib/activity';
import {normalizeWriting, type WritingState} from '../lib/writing';
import {addAttempt, normalizeAttempts, type TaskAttempt} from '../lib/attempts';

/** Everything one learner's phone remembers. Stored under le:v1:learner:<id>. */
export interface LearnerProgress {
  version: 1;
  learnerId: string;
  trackId: TrackId;
  /** ISO time of the last change, used for conflict resolution during sync. */
  updatedAt: string;
  xp: number;
  streak: StreakState;
  completed: Record<string, CompletedLesson>;
  items: Record<string, ItemState>;
  history: HistoryEntry[];
  /** Sentences made in the Tenses lab, oldest first. */
  sentences: LabSentence[];
  settings: {hint: HintLang};
  /** IELTS Writing drafts and the last submissions with their feedback (absent in older saves). */
  writing?: WritingState;
  /** Per-day activity & accuracy tracking (absent in older saves). */
  activity?: Record<DayKey, DailyActivity>;
  /** Practice tasks finished before (IELTS sections, level exam cards), by `<kind>:<id>` (absent in older saves). */
  attempts?: Record<string, TaskAttempt>;
}

/** One sentence a learner built and saved in the Tenses lab. */
export interface LabSentence {
  id: string;
  text: string;
  tense: 'present-simple' | 'past-simple';
  form: 'positive' | 'negative' | 'question';
  tokens: {text: string; role: 'subject' | 'verb' | 'object' | 'time'}[];
  date: DayKey;
  createdAt: string;
}

export interface CompletedLesson {
  firstCompleted: DayKey;
  lastCompleted: DayKey;
  times: number;
  bestAccuracy: number;
}

export interface HistoryEntry {
  /** Unique, so two phones' histories can be merged without duplicates (older saves may lack it). */
  id?: string;
  date: DayKey;
  /** 'lab' = three sentences made in the Tenses lab that day. */
  kind: 'lesson' | 'review' | 'lab';
  lessonId?: string;
  correct: number;
  wrong: number;
  seconds: number;
  mistakes: string[];
  /** XP this session earned (older saves may lack it). */
  xp?: number;
}

export const HISTORY_LIMIT = 200;
export const SENTENCE_LIMIT = 300;

/** A random id; crypto.randomUUID where the browser has it. */
export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyProgress(learnerId: string, trackId: TrackId): LearnerProgress {
  return {
    version: 1,
    learnerId,
    trackId,
    updatedAt: new Date(0).toISOString(),
    xp: 0,
    streak: emptyStreak(),
    completed: {},
    items: {},
    history: [],
    sentences: [],
    settings: {hint: 'uz'},
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isStreak(v: unknown): v is StreakState {
  return (
    isObj(v) &&
    typeof v.current === 'number' &&
    typeof v.longest === 'number' &&
    (v.lastActive === null || isValidDayKey(v.lastActive)) &&
    Array.isArray(v.activeDays)
  );
}

/**
 * Shape check used when reading the local cache and the server copy. Tolerant
 * of saves made before sentences / history ids existed: run `normalizeProgress`
 * after it.
 */
export function isLearnerProgress(v: unknown): v is LearnerProgress {
  return (
    isObj(v) &&
    v.version === 1 &&
    typeof v.learnerId === 'string' &&
    v.trackId === 'g1' &&
    typeof v.xp === 'number' &&
    isStreak(v.streak) &&
    isObj(v.completed) &&
    isObj(v.items) &&
    Array.isArray(v.history) &&
    (v.sentences === undefined || Array.isArray(v.sentences)) &&
    (v.writing === undefined || isObj(v.writing)) &&
    (v.activity === undefined || isObj(v.activity)) &&
    (v.attempts === undefined || isObj(v.attempts)) &&
    isObj(v.settings)
  );
}

/** Fills fields that older saves don't have. Doesn't invent history ids (merge keys those by content). */
export function normalizeProgress(p: LearnerProgress): LearnerProgress {
  const hint = p.settings?.hint;
  return {
    ...p,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date(0).toISOString(),
    sentences: Array.isArray(p.sentences) ? p.sentences : [],
    settings: {...p.settings, hint: hint === 'uz' || hint === 'none' ? hint : 'uz'},
    ...(p.writing !== undefined ? {writing: normalizeWriting(p.writing)} : {}),
    ...(p.activity !== undefined ? {activity: normalizeActivity(p.activity)} : {}),
    ...(p.attempts !== undefined ? {attempts: normalizeAttempts(p.attempts)} : {}),
  };
}

/** A practice task finished (checked) once more. Pure. */
export function applyAttempt(p: LearnerProgress, key: string, result: {score: number; total: number}, today: DayKey, now: string): LearnerProgress {
  return {...p, updatedAt: now, attempts: addAttempt(p.attempts, key, result, today)};
}

export interface SessionInput {
  kind: 'lesson' | 'review';
  lesson?: Lesson;
  summary: SessionSummary;
  seconds: number;
}

/**
 * Grades one item practised in a session. A right answer on an item that is
 * not due yet (a warm-up of yesterday's words, or a word that comes back in a
 * later lesson) is counted but doesn't move it up a box early, so the spacing
 * stays 1/2/4/7/14/30 days. A wrong answer always counts.
 */
export function gradeInSession(s: ItemState, correct: boolean, today: DayKey): ItemState {
  if (correct && s.due > today) {
    return {...s, seen: s.seen + 1, correct: s.correct + 1, lastSeen: today};
  }
  return grade(s, correct, today);
}

/**
 * A finished lesson or review: new words join the bank, every practised item
 * is graded for spaced review, the streak counts today, XP is added.
 * Pure: `today` and `now` are passed in.
 */
export function applyActivityTick(
  p: LearnerProgress,
  day: DayKey,
  delta: {openDelta: number; activeDelta: number; leftDelta: number},
  now: string,
): LearnerProgress {
  const prevMap = p.activity ?? {};
  const cur = prevMap[day] ?? emptyDailyActivity();
  const openSeconds = cur.openSeconds + Math.max(0, Math.round(delta.openDelta));
  const activeSeconds = Math.min(openSeconds, cur.activeSeconds + Math.max(0, Math.round(delta.activeDelta)));
  const timesLeft = cur.timesLeft + Math.max(0, Math.round(delta.leftDelta));
  return {
    ...p,
    updatedAt: now,
    activity: normalizeActivity({...prevMap, [day]: {...cur, openSeconds, activeSeconds, timesLeft}}),
  };
}

export function applyAnswerMetrics(
  p: LearnerProgress,
  day: DayKey,
  metrics: {total: number; correct: number; tooFast?: number},
  now: string,
): LearnerProgress {
  const prevMap = p.activity ?? {};
  const cur = prevMap[day] ?? emptyDailyActivity();
  const addTotal = Math.max(0, Math.round(metrics.total));
  const addCorrect = Math.min(addTotal, Math.max(0, Math.round(metrics.correct)));
  const addFast = Math.min(addTotal, Math.max(0, Math.round(metrics.tooFast ?? 0)));
  return {
    ...p,
    updatedAt: now,
    activity: normalizeActivity({
      ...prevMap,
      [day]: {
        ...cur,
        answers: cur.answers + addTotal,
        correctAnswers: cur.correctAnswers + addCorrect,
        tooFastAnswers: cur.tooFastAnswers + addFast,
      },
    }),
  };
}

export function applySession(p: LearnerProgress, input: SessionInput, today: DayKey, now: string): LearnerProgress {
  const items = {...p.items};
  for (const id of input.lesson?.newItems ?? []) {
    if (!items[id]) items[id] = newItem(id, today);
  }
  for (const g of input.summary.grades) {
    items[g.itemId] = gradeInSession(items[g.itemId] ?? newItem(g.itemId, today), g.correct, today);
  }
  const completed = {...p.completed};
  if (input.kind === 'lesson' && input.lesson) {
    const prev = completed[input.lesson.id];
    completed[input.lesson.id] = {
      firstCompleted: prev?.firstCompleted ?? today,
      lastCompleted: today,
      times: (prev?.times ?? 0) + 1,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, input.summary.accuracy),
    };
  }
  const xp = xpFor(input.kind, input.summary);
  const entry: HistoryEntry = {
    id: newId(),
    date: today,
    kind: input.kind,
    lessonId: input.lesson?.id,
    correct: input.summary.firstTryCorrect,
    wrong: input.summary.total - input.summary.firstTryCorrect,
    seconds: Math.max(0, Math.round(input.seconds)),
    mistakes: input.summary.mistakes,
    xp,
  };
  const avgMs = input.summary.total > 0 ? (input.seconds * 1000) / input.summary.total : 0;
  const tooFast = input.seconds > 0 && isTooFastAnswer(avgMs) ? input.summary.total : 0;
  const withSession: LearnerProgress = {
    ...p,
    updatedAt: now,
    xp: p.xp + xp,
    streak: recordActivity(p.streak, today),
    completed,
    items,
    history: [...p.history, entry].slice(-HISTORY_LIMIT),
  };
  return applyAnswerMetrics(withSession, today, {total: input.summary.total, correct: input.summary.firstTryCorrect, tooFast}, now);
}

/** One flashcard graded on the Words screen ("I knew it" / "Not yet"). */
export function applyFlashcard(p: LearnerProgress, itemId: string, correct: boolean, today: DayKey, now: string): LearnerProgress {
  const prev = p.items[itemId] ?? newItem(itemId, today);
  const next = {...p, updatedAt: now, items: {...p.items, [itemId]: gradeInSession(prev, correct, today)}};
  return applyAnswerMetrics(next, today, {total: 1, correct: correct ? 1 : 0}, now);
}

/** A sentence saved in the Tenses lab (newest kept, at most SENTENCE_LIMIT). */
/** Sentences saved in one day that count as practice for the streak. */
export const LAB_SENTENCES_PER_DAY = 3;
export const LAB_XP = 5;

/**
 * Saves a Tenses-lab sentence. The third one saved on a day counts as that
 * day's practice: the streak goes on, +5 XP, and one 'lab' history entry.
 */
export function applySentence(p: LearnerProgress, sentence: LabSentence, now: string): LearnerProgress {
  const rest = p.sentences.filter(x => x.id !== sentence.id);
  const next: LearnerProgress = {...p, updatedAt: now, sentences: [...rest, sentence].slice(-SENTENCE_LIMIT)};
  const today = sentence.date;
  const todays = next.sentences.filter(x => x.date === today).length;
  const counted = p.history.some(h => h.kind === 'lab' && h.date === today);
  if (todays < LAB_SENTENCES_PER_DAY || counted) return next;
  const entry: HistoryEntry = {id: newId(), date: today, kind: 'lab', correct: todays, wrong: 0, seconds: 0, mistakes: [], xp: LAB_XP};
  return {
    ...next,
    xp: p.xp + LAB_XP,
    streak: recordActivity(p.streak, today),
    history: [...p.history, entry].slice(-HISTORY_LIMIT),
  };
}
