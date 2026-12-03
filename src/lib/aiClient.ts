import {serverMode} from '../server/index';
import {getLearnerSession, isSessionValid} from '../state/session';
import {isWritingFeedback, type WritingFeedback, type WritingKind, type WritingStage} from './writing';

/**
 * Browser side of POST /api/ai/writing-feedback (api/ai/writing-feedback.ts).
 * Sends the learner's Supabase access token; the server derives the user from it.
 * Never fabricates feedback: anything but a validated 200 becomes an error result.
 */
export type FeedbackResult =
  | {ok: true; feedback: WritingFeedback; usage?: {used: number; limit: number; resetsAt: string}}
  | {ok: false; error: 'demo' | 'unauthorized' | 'not_configured' | 'invalid_input' | 'invalid_response' | 'unavailable' | 'timeout' | 'network'}
  | {ok: false; error: 'rate_limited'; limit: number; resetsAt: string};

export const AI_ENDPOINT = '/api/ai/writing-feedback';
const CLIENT_TIMEOUT_MS = 45_000;

export interface FeedbackRequest {
  task: WritingKind;
  stage?: WritingStage;
  prompt: string;
  essay: string;
}

export interface AiClientDeps {
  fetchImpl?: typeof fetch;
  mode?: typeof serverMode;
  token?: () => string | null;
}

function sessionToken(): string | null {
  const s = getLearnerSession();
  return isSessionValid(s) ? s.token : null;
}

export async function requestWritingFeedback(req: FeedbackRequest, deps: AiClientDeps = {}, signal?: AbortSignal): Promise<FeedbackResult> {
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
    res = await (deps.fetchImpl ?? fetch)(AI_ENDPOINT, {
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
    if (!isWritingFeedback(b.feedback)) return {ok: false, error: 'invalid_response'};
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
