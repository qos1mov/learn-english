import {serverMode} from '../server/index';
import {getLearnerSession, isSessionValid} from '../state/session';

export interface TutorHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorContext {
  level: string;
  accuracyPercent: number | null;
  activeMinutes: number;
  recentMistakes: string[];
}

export interface TutorRequest {
  message: string;
  history?: TutorHistoryMessage[];
  context: TutorContext;
}

export type TutorClientResult =
  | {ok: true; reply: string; model: string; usage?: {used: number; limit: number; resetsAt: string}}
  | {
      ok: false;
      error: 'demo' | 'unauthorized' | 'not_configured' | 'invalid_input' | 'invalid_response' | 'unavailable' | 'timeout' | 'network';
    }
  | {ok: false; error: 'rate_limited'; limit: number; resetsAt: string};

export interface TutorClientDeps {
  fetchImpl?: typeof fetch;
  mode?: typeof serverMode;
  token?: () => string | null;
}

export const TUTOR_ENDPOINT = '/api/ai/tutor';
const CLIENT_TIMEOUT_MS = 45_000;

function sessionToken(): string | null {
  const s = getLearnerSession();
  return isSessionValid(s) ? s.token : null;
}

/** Browser client for POST /api/ai/tutor. Never fabricates replies on failure. */
export async function requestTutorReply(
  req: TutorRequest,
  deps: TutorClientDeps = {},
  signal?: AbortSignal,
): Promise<TutorClientResult> {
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
    res = await (deps.fetchImpl ?? fetch)(TUTOR_ENDPOINT, {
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
    if (typeof b.reply !== 'string' || !b.reply.trim()) {
      return {ok: false, error: 'invalid_response'};
    }
    const model = typeof b.model === 'string' && b.model.trim() ? b.model : 'unknown';
    const u = b.usage as Record<string, unknown> | undefined;
    const usage =
      u && typeof u.used === 'number' && typeof u.limit === 'number' && typeof u.resetsAt === 'string'
        ? {used: u.used, limit: u.limit, resetsAt: u.resetsAt}
        : undefined;
    return {ok: true, reply: b.reply.trim(), model, usage};
  }

  switch (res.status) {
    case 401:
      return {ok: false, error: 'unauthorized'};
    case 400:
    case 413:
      return {ok: false, error: 'invalid_input'};
    case 429:
      return {
        ok: false,
        error: 'rate_limited',
        limit: typeof b.limit === 'number' ? b.limit : 0,
        resetsAt: typeof b.resetsAt === 'string' ? b.resetsAt : '',
      };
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
