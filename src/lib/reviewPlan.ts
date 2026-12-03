import {addDays, diffDays, type DayKey} from './dates';
import type {ItemState} from './srs';

/**
 * Phase 5 review planning (ROADMAP 7.2-7.7). Pure functions only; the caller
 * passes `today` so tests never depend on the real clock.
 */

/** Hard cap on reviews offered in one day. */
export const REVIEW_CAP = 15;
/** After this many days away the learner gets a short diagnostic review first. */
export const LONG_BREAK_DAYS = 7;

/**
 * 'Bilmayman' / 'taxmin qildim': recorded as not recalled, with no penalty.
 * Difficulty and lapses stay unchanged; the item drops at most one box and
 * comes back tomorrow (a short interval), never today in a loop.
 */
export function markNotRecalled(s: ItemState, today: DayKey): ItemState {
  return {
    ...s,
    seen: s.seen + 1,
    lastSeen: today,
    box: Math.max(0, Math.min(s.box, 1)),
    due: addDays(today, 1),
  };
}

/** Priority: days overdue plus error weight (wrong share, lapses). Higher first. */
export function reviewPriority(s: ItemState, today: DayKey): number {
  const overdue = Math.max(0, diffDays(s.due, today));
  const errorRate = s.seen > 0 ? s.wrong / s.seen : 0;
  return overdue + errorRate * 5 + (s.lapses ?? 0) * 2;
}

/** Due items, most useful first, capped (default 15). Deterministic tie-break by id. */
export function prioritizedReviews(states: Iterable<ItemState>, today: DayKey, cap = REVIEW_CAP): ItemState[] {
  return [...states]
    .filter(s => s.due <= today)
    .sort((a, b) => reviewPriority(b, today) - reviewPriority(a, today) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, Math.max(0, cap));
}

/**
 * Tops a review list up to `min` items with the weakest items that are not yet
 * due (highest error weight first), so a returning learner still gets 3 reviews.
 */
function topUp(picked: ItemState[], all: ItemState[], today: DayKey, min: number): ItemState[] {
  if (picked.length >= min) return picked;
  const taken = new Set(picked.map(s => s.id));
  const weight = (s: ItemState) => (s.seen > 0 ? s.wrong / s.seen : 0) * 5 + (s.lapses ?? 0) * 2;
  const extra = all
    .filter(s => !taken.has(s.id) && s.due > today)
    .sort((a, b) => weight(b) - weight(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, min - picked.length);
  return [...picked, ...extra];
}

export interface ReturnPlan {
  /** Days since the learner last studied (0 when they studied today or never). */
  daysAway: number;
  mode: 'normal' | 'returning' | 'diagnostic';
  reviews: ItemState[];
  /** Always true: a missed day never blocks the next lesson. */
  includeNextLesson: true;
  messageUz: string;
}

/**
 * Missed days create no debt. A returning learner (2-6 days away) gets 3-5
 * reviews plus the next lesson; after 7+ days a short diagnostic review (5).
 */
export function planForReturn(states: Iterable<ItemState>, lastStudyDay: DayKey | null, today: DayKey): ReturnPlan {
  const all = [...states];
  const daysAway = lastStudyDay ? Math.max(0, diffDays(lastStudyDay, today)) : 0;
  if (daysAway >= LONG_BREAK_DAYS) {
    const reviews = prioritizedReviews(all, today, 5);
    return {daysAway, mode: 'diagnostic', reviews, includeNextLesson: true, messageUz: "Xush kelibsiz! Qayerdan davom etishni bilish uchun qisqa takror qilamiz."};
  }
  if (daysAway >= 2) {
    const due = prioritizedReviews(all, today, 5);
    const reviews = topUp(due, all, today, 3);
    return {daysAway, mode: 'returning', reviews, includeNextLesson: true, messageUz: "Qaytganingiz yaxshi. Bir nechta takror va keyingi dars sizni kutmoqda."};
  }
  return {daysAway, mode: 'normal', reviews: prioritizedReviews(all, today), includeNextLesson: true, messageUz: ''};
}

export interface MasteryAttempt {
  day: DayKey;
  /** 0..1 */
  accuracy: number;
}

export const MASTERY_ACCURACY = 0.8;
export const FORMATIVE_CONTINUE = 0.6;

/**
 * Formative pass (continue) and mastery are separate. Mastery needs >= 80% on
 * at least two attempts taken on different days.
 */
export function masteryStatus(attempts: MasteryAttempt[]): {canContinue: boolean; mastered: boolean; masteredDays: number} {
  const best = attempts.reduce((m, a) => Math.max(m, a.accuracy), 0);
  const days = new Set(attempts.filter(a => a.accuracy >= MASTERY_ACCURACY - 1e-9).map(a => a.day));
  return {canContinue: best >= FORMATIVE_CONTINUE - 1e-9, mastered: days.size >= 2, masteredDays: days.size};
}

/** Local-calendar day key for a moment, in an explicit IANA time zone. */
export function localDayKey(at: Date, timeZone: string): DayKey {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(at);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
