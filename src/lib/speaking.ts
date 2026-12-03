import {serverMode} from '../server/index';
import {getLearnerSession, isSessionValid} from '../state/session';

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
export const SPEAKING_ENDPOINT = '/api/ai/speaking-feedback';
const CLIENT_TIMEOUT_MS = 45_000;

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

export type SpeakingFeedbackResult =
  | {ok: true; feedback: SpeakingFeedback; usage?: {used: number; limit: number; resetsAt: string}}
  | {ok: false; error: 'demo' | 'unauthorized' | 'not_configured' | 'invalid_input' | 'invalid_response' | 'unavailable' | 'timeout' | 'network'}
  | {ok: false; error: 'rate_limited'; limit: number; resetsAt: string};

export interface SpeakingRequest {
  part: SpeakingPart;
  prompt: string;
  transcript: string;
  durationSec?: number;
}

export interface SpeakingClientDeps {
  fetchImpl?: typeof fetch;
  mode?: typeof serverMode;
  token?: () => string | null;
}

function sessionToken(): string | null {
  const s = getLearnerSession();
  return isSessionValid(s) ? s.token : null;
}

export async function requestSpeakingFeedback(
  req: SpeakingRequest,
  deps: SpeakingClientDeps = {},
  signal?: AbortSignal,
): Promise<SpeakingFeedbackResult> {
  const mode = deps.mode ?? serverMode;
  if (mode !== 'supabase') return {ok: false, error: 'demo'};
  const token = (deps.token ?? sessionToken)();
  if (!token) return {ok: false, error: 'unauthorized'};

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CLIENT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, {once: true});
  let res: Response;
  try {
    res = await (deps.fetchImpl ?? fetch)(SPEAKING_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
      body: JSON.stringify(req),
      signal: controller.signal,
    });
  } catch {
    return {ok: false, error: timedOut ? 'timeout' : 'network'};
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;

  if (res.ok) {
    if (!isSpeakingFeedback(b.feedback)) return {ok: false, error: 'invalid_response'};
    const u = b.usage as Record<string, unknown> | undefined;
    const usage = u && typeof u.used === 'number' && typeof u.limit === 'number' && typeof u.resetsAt === 'string' ? {used: u.used, limit: u.limit, resetsAt: u.resetsAt} : undefined;
    return {ok: true, feedback: b.feedback, usage};
  }
  switch (res.status) {
    case 401:
      return {ok: false, error: 'unauthorized'};
    case 400:
    case 413:
      return {ok: false, error: 'invalid_input'};
    case 429:
      return {ok: false, error: 'rate_limited', limit: typeof b.limit === 'number' ? b.limit : 0, resetsAt: typeof b.resetsAt === 'string' ? b.resetsAt : ''};
    case 504:
      return {ok: false, error: 'timeout'};
    case 502:
      return {ok: false, error: b.error === 'ai_invalid_response' ? 'invalid_response' : 'unavailable'};
    case 503:
      return {ok: false, error: b.error === 'ai_not_configured' ? 'not_configured' : 'unavailable'};
    default:
      return {ok: false, error: 'unavailable'};
  }
}
