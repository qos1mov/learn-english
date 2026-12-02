import {isValidDayKey, type DayKey} from './dates';

/** Input or audio playback keeps the learner "active" for 90 seconds while visible & focused. */
export const ACTIVITY_WINDOW_MS = 90_000;
/** Answers submitted faster than 1.5s are flagged as too-fast guessing. */
export const TOO_FAST_MS = 1_500;
export const ACTIVITY_DAYS_LIMIT = 90;

export interface DailyActivity {
  openSeconds: number;
  activeSeconds: number;
  timesLeft: number;
  answers: number;
  correctAnswers: number;
  tooFastAnswers: number;
}

export function emptyDailyActivity(): DailyActivity {
  return {
    openSeconds: 0,
    activeSeconds: 0,
    timesLeft: 0,
    answers: 0,
    correctAnswers: 0,
    tooFastAnswers: 0,
  };
}

export interface ActiveTickInput {
  visible: boolean;
  focused: boolean;
  nowMs: number;
  lastInputMs: number;
  lastAudioMs: number;
  audioPlaying?: boolean;
}

/**
 * Active time is counted ONLY when the tab is visible AND focused AND there was
 * user input or audio playback in the last 90 seconds.
 */
export function isActiveTick(input: ActiveTickInput): boolean {
  if (!input.visible || !input.focused) return false;
  if (input.audioPlaying) return true;
  const lastEvent = Math.max(input.lastInputMs, input.lastAudioMs);
  if (lastEvent <= 0) return false;
  return input.nowMs - lastEvent <= ACTIVITY_WINDOW_MS;
}

export function isTooFastAnswer(elapsedMs: number): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= 0 && elapsedMs < TOO_FAST_MS;
}

export function accuracyPercent(d: Pick<DailyActivity, 'answers' | 'correctAnswers'>): number | null {
  if (d.answers <= 0) return null;
  return Math.round((Math.min(d.correctAnswers, d.answers) / d.answers) * 100);
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

const nonNegInt = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

export function normalizeDailyActivity(raw: unknown): DailyActivity {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return emptyDailyActivity();
  const r = raw as Record<string, unknown>;
  const answers = nonNegInt(r.answers);
  const correctAnswers = Math.min(answers, nonNegInt(r.correctAnswers));
  const tooFastAnswers = Math.min(answers, nonNegInt(r.tooFastAnswers));
  const openSeconds = nonNegInt(r.openSeconds);
  const activeSeconds = Math.min(openSeconds, nonNegInt(r.activeSeconds));
  return {
    openSeconds,
    activeSeconds,
    timesLeft: nonNegInt(r.timesLeft),
    answers,
    correctAnswers,
    tooFastAnswers,
  };
}

export function normalizeActivity(raw: unknown): Record<DayKey, DailyActivity> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([k]) => isValidDayKey(k))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(-ACTIVITY_DAYS_LIMIT);
  const out: Record<DayKey, DailyActivity> = {};
  for (const [k, v] of entries) out[k] = normalizeDailyActivity(v);
  return out;
}

export function mergeActivity(
  a: Record<DayKey, DailyActivity>,
  b: Record<DayKey, DailyActivity>,
): Record<DayKey, DailyActivity> {
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]))
    .filter(isValidDayKey)
    .sort()
    .slice(-ACTIVITY_DAYS_LIMIT);
  const out: Record<DayKey, DailyActivity> = {};
  for (const k of keys) {
    const da = a[k] ?? emptyDailyActivity();
    const db = b[k] ?? emptyDailyActivity();
    const openSeconds = Math.max(da.openSeconds, db.openSeconds);
    const activeSeconds = Math.min(openSeconds, Math.max(da.activeSeconds, db.activeSeconds));
    const answers = Math.max(da.answers, db.answers);
    out[k] = {
      openSeconds,
      activeSeconds,
      timesLeft: Math.max(da.timesLeft, db.timesLeft),
      answers,
      correctAnswers: Math.min(answers, Math.max(da.correctAnswers, db.correctAnswers)),
      tooFastAnswers: Math.min(answers, Math.max(da.tooFastAnswers, db.tooFastAnswers)),
    };
  }
  return out;
}
