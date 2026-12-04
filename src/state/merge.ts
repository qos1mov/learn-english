import type {ItemState} from '../lib/srs';
import {streakFromDays} from '../lib/streak';
import {mergeActivity} from '../lib/activity';
import {emptyWriting, mergeWriting} from '../lib/writing';
import {mergeAttempts} from '../lib/attempts';
import {mergeGuidedStates, migrateGuidedDay} from '../lib/guidedState';
import {EVIDENCE_DAYS_KEPT, GUIDED_DAYS_KEPT, HISTORY_LIMIT, SENTENCE_LIMIT, lastDays, normalizeProgress, type CompletedLesson, type DayEvidence, type HistoryEntry, type LabSentence, type LearnerProgress} from './model';

/**
 * Two copies of one learner's progress (this phone and the server, or two
 * phones) become one, without losing anything either side did. Pure, and
 * order-independent for everything except settings (the newer copy wins).
 *
 * - words: per item, the copy that was practised more (tie: the later due)
 * - lessons: earliest first finish, latest last finish, most times, best score
 * - history and sentences: everything from both, once
 * - streak: rebuilt from both sides' active days
 * - xp: the larger total
 */
export function mergeProgress(aIn: LearnerProgress, bIn: LearnerProgress): LearnerProgress {
  const a = normalizeProgress(aIn);
  const b = normalizeProgress(bIn);
  const newer = b.updatedAt > a.updatedAt ? b : a;

  return {
    version: 1,
    learnerId: a.learnerId,
    trackId: a.trackId,
    updatedAt: newer.updatedAt,
    xp: Math.max(a.xp, b.xp),
    streak: streakFromDays([...a.streak.activeDays, ...b.streak.activeDays], Math.max(a.streak.longest, b.streak.longest)),
    completed: mergeRecord(a.completed, b.completed, mergeCompleted),
    items: mergeRecord(a.items, b.items, pickItem),
    history: mergeHistory(a.history, b.history),
    sentences: mergeSentences(a.sentences, b.sentences),
    // Newer copy wins, but a setting only the older copy has (chosen on that phone) is kept.
    settings: {...(newer === a ? b : a).settings, ...newer.settings},
    ...(a.writing || b.writing ? {writing: mergeWriting(a.writing ?? emptyWriting(), b.writing ?? emptyWriting())} : {}),
    ...(a.activity || b.activity ? {activity: mergeActivity(a.activity ?? {}, b.activity ?? {})} : {}),
    ...(a.attempts || b.attempts ? {attempts: mergeAttempts(a.attempts ?? {}, b.attempts ?? {})} : {}),
    ...pickDefined('onboarding', earliest(a.onboarding, b.onboarding, o => o.at)),
    ...pickDefined('placement', latestOf(a.placement, b.placement, r => r.takenAt)),
    ...(a.guided || b.guided ? {guided: mergeGuided(a.learnerId, a.guided ?? {}, b.guided ?? {})} : {}),
    ...(a.evidence || b.evidence ? {evidence: mergeEvidence(a.evidence ?? {}, b.evidence ?? {})} : {}),
  };
}

const pickDefined = <K extends string, V>(k: K, v: V | undefined) => (v === undefined ? {} : ({[k]: v} as Record<K, V>));

/** The first choice made stands (the other phone may not have seen it yet). Tie: deterministic. */
function earliest<T>(x: T | undefined, y: T | undefined, at: (v: T) => string): T | undefined {
  if (!x || !y) return x ?? y;
  return at(x) !== at(y) ? (at(x) < at(y) ? x : y) : stableStringify(x) <= stableStringify(y) ? x : y;
}

/** The newest result stands (a retaken placement test replaces the old one). */
function latestOf<T>(x: T | undefined, y: T | undefined, at: (v: T) => string): T | undefined {
  if (!x || !y) return x ?? y;
  return at(x) !== at(y) ? (at(x) > at(y) ? x : y) : stableStringify(x) >= stableStringify(y) ? x : y;
}

/** Per day: every step done on either phone stays done. */
function mergeGuided(learnerId: string, a: LearnerProgress['guided'] & object, b: LearnerProgress['guided'] & object) {
  const out: NonNullable<LearnerProgress['guided']> = {};
  for (const day of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = migrateGuidedDay(a[day], learnerId, day);
    const y = migrateGuidedDay(b[day], learnerId, day);
    const m = x && y ? mergeGuidedStates(x, y) : (x ?? y);
    if (m) out[day] = m;
  }
  return lastDays(out, GUIDED_DAYS_KEPT);
}

/** Per day, kind and task: the larger amount (evidence never goes down). */
function mergeEvidence(a: Record<string, DayEvidence>, b: Record<string, DayEvidence>): Record<string, DayEvidence> {
  const out: Record<string, DayEvidence> = {};
  for (const day of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const merged: DayEvidence = {};
    for (const kind of ['listening', 'speaking'] as const) {
      const x = cleanAmounts(a[day]?.[kind]);
      const y = cleanAmounts(b[day]?.[kind]);
      const refs = [...new Set([...Object.keys(x), ...Object.keys(y)])].sort();
      if (refs.length) merged[kind] = Object.fromEntries(refs.map(r => [r, Math.max(x[r] ?? 0, y[r] ?? 0)]));
    }
    out[day] = merged;
  }
  return lastDays(out, EVIDENCE_DAYS_KEPT);
}

export function cleanAmounts(v: unknown): Record<string, number> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[k] = n;
  return out;
}

function mergeRecord<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const id of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    const x = a[id];
    const y = b[id];
    out[id] = x === undefined ? y : y === undefined ? x : pick(x, y);
  }
  return out;
}

function pickItem(x: ItemState, y: ItemState): ItemState {
  if (x.seen !== y.seen) return x.seen > y.seen ? x : y;
  if (x.due !== y.due) return x.due > y.due ? x : y;
  // Fully tied: pick deterministically so merge(a, b) equals merge(b, a).
  return JSON.stringify(x) >= JSON.stringify(y) ? x : y;
}

function mergeCompleted(x: CompletedLesson, y: CompletedLesson): CompletedLesson {
  return {
    firstCompleted: x.firstCompleted < y.firstCompleted ? x.firstCompleted : y.firstCompleted,
    lastCompleted: x.lastCompleted > y.lastCompleted ? x.lastCompleted : y.lastCompleted,
    times: Math.max(x.times, y.times),
    bestAccuracy: Math.max(x.bestAccuracy, y.bestAccuracy),
  };
}

/** Old entries have no id: they are the same entry when every field matches. */
export function historyKey(e: HistoryEntry): string {
  return e.id ?? `legacy|${e.date}|${e.kind}|${e.lessonId ?? ''}|${e.correct}|${e.wrong}|${e.seconds}`;
}

function mergeHistory(a: HistoryEntry[], b: HistoryEntry[]): HistoryEntry[] {
  const seen = new Map<string, HistoryEntry>();
  for (const e of [...a, ...b]) if (!seen.has(historyKey(e))) seen.set(historyKey(e), e);
  // Array sort is stable: entries of the same day keep the order they had.
  return [...seen.values()].sort((x, y) => (x.date === y.date ? 0 : x.date < y.date ? -1 : 1)).slice(-HISTORY_LIMIT);
}

function mergeSentences(a: LabSentence[], b: LabSentence[]): LabSentence[] {
  const byId = new Map<string, LabSentence>();
  for (const s of [...a, ...b]) if (!byId.has(s.id)) byId.set(s.id, s);
  return [...byId.values()].sort((x, y) => (x.createdAt === y.createdAt ? 0 : x.createdAt < y.createdAt ? -1 : 1)).slice(-SENTENCE_LIMIT);
}

/** JSON with sorted keys: the server (jsonb) reorders keys, so plain JSON.stringify can't compare copies. */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter(k => o[k] !== undefined)
      .sort()
      .map(k => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

export function sameProgress(a: LearnerProgress, b: LearnerProgress): boolean {
  return stableStringify(a) === stableStringify(b);
}
