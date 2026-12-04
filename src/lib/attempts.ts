import {isValidDayKey, type DayKey} from './dates';

/**
 * Proof that a practice task was done before, kept in the synced progress so it shows on every
 * phone: IELTS Reading passages, Listening sections, Speaking prompts and the Level Exam cards.
 * Lessons (`completed`) and Writing tasks (`writing.completedTasks`) have their own records.
 *
 * Keys are `<kind>:<task id>`, e.g. `reading:p1`, `listening:s2`, `speaking:p1-hometown`,
 * `exam-reading:a2-r1`, `exam:a1` (the 80% level exam).
 */
export interface TaskAttempt {
  first: DayKey;
  last: DayKey;
  times: number;
  /** Best score so far, out of `total`. total 0 = not scored (a speaking answer: score = words). */
  best: number;
  total: number;
}

export type AttemptKind = 'reading' | 'listening' | 'speaking' | 'exam' | 'exam-reading' | 'exam-listening' | 'exam-speaking' | 'exam-pron';

export const attemptKey = (kind: AttemptKind, id: string) => `${kind}:${id}`;

/** Keeps at most this many records (oldest last-done first out) so the save stays small. */
export const ATTEMPT_LIMIT = 500;

const ratio = (a: TaskAttempt) => (a.total > 0 ? a.best / a.total : a.best);

export function isTaskAttempt(v: unknown): v is TaskAttempt {
  const o = v as TaskAttempt | null;
  return Boolean(
    o &&
      typeof o === 'object' &&
      isValidDayKey(o.first) &&
      isValidDayKey(o.last) &&
      Number.isFinite(o.times) &&
      o.times >= 1 &&
      Number.isFinite(o.best) &&
      o.best >= 0 &&
      Number.isFinite(o.total) &&
      o.total >= 0,
  );
}

function cap(map: Record<string, TaskAttempt>): Record<string, TaskAttempt> {
  const keys = Object.keys(map);
  if (keys.length <= ATTEMPT_LIMIT) return map;
  const keep = keys.sort((x, y) => (map[y].last < map[x].last ? -1 : map[y].last > map[x].last ? 1 : x < y ? -1 : 1)).slice(0, ATTEMPT_LIMIT);
  return Object.fromEntries(keep.sort().map(k => [k, map[k]]));
}

/** Drops anything malformed (an older or tampered save). */
export function normalizeAttempts(raw: unknown): Record<string, TaskAttempt> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, TaskAttempt> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (k.length > 0 && k.length <= 200 && isTaskAttempt(v)) {
      out[k] = {first: v.first, last: v.last, times: Math.floor(v.times), best: v.best, total: v.total};
    }
  }
  return cap(out);
}

/** One more finish of a task. Pure. */
export function addAttempt(
  map: Record<string, TaskAttempt> | undefined,
  key: string,
  result: {score: number; total: number},
  today: DayKey,
): Record<string, TaskAttempt> {
  const prev = map?.[key];
  const score = Math.max(0, Number.isFinite(result.score) ? result.score : 0);
  const total = Math.max(0, Number.isFinite(result.total) ? result.total : 0);
  const now: TaskAttempt = {first: today, last: today, times: 1, best: score, total};
  if (!prev) return cap({...(map ?? {}), [key]: now});
  const better = ratio(now) > ratio(prev) ? now : prev;
  return cap({
    ...map,
    [key]: {
      first: prev.first < today ? prev.first : today,
      last: prev.last > today ? prev.last : today,
      times: prev.times + 1,
      best: better.best,
      total: better.total,
    },
  });
}

/** Two phones' records: earliest first, latest last, more times, the better score. Order-independent. */
export function mergeAttempts(a: Record<string, TaskAttempt>, b: Record<string, TaskAttempt>): Record<string, TaskAttempt> {
  const out: Record<string, TaskAttempt> = {};
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    const x = a[k];
    const y = b[k];
    if (!x || !y) {
      out[k] = (x ?? y)!;
      continue;
    }
    const rx = ratio(x);
    const ry = ratio(y);
    const better = rx !== ry ? (rx > ry ? x : y) : x.total >= y.total ? x : y;
    out[k] = {
      first: x.first < y.first ? x.first : y.first,
      last: x.last > y.last ? x.last : y.last,
      times: Math.max(x.times, y.times),
      best: better.best,
      total: better.total,
    };
  }
  return cap(out);
}
