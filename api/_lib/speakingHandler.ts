import {bearerToken, createServiceClient, createUserClient, supabaseEnv, verifyUser, type ClientFactory, type ServiceClientFactory} from './auth.js';
import {providerFromEnv} from './provider.js';
import {consumeAllowance, dailyLimit, globalLimit, refundAllowance} from './rateLimit.js';
import {AiError, type AiProvider} from './types.js';
import {parseSpeakingInput} from './validate.js';

export interface SpeakingHandlerDeps {
  env: Record<string, string | undefined>;
  createClient?: ClientFactory;
  createServiceClient?: ServiceClientFactory;
  provider?: (env: Record<string, string | undefined>) => AiProvider | null;
}

const MAX_BODY_BYTES = 48_000;

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra},
  });
}

/** POST /api/ai/speaking-feedback. Pure over its deps, so tests can mock Supabase and fetch. */
export async function handleSpeakingFeedback(req: Request, deps: SpeakingHandlerDeps): Promise<Response> {
  if (req.method !== 'POST') return json(405, {error: 'method_not_allowed'}, {Allow: 'POST'});

  const token = bearerToken(req.headers.get('authorization'));
  if (!token) return json(401, {error: 'unauthorized'});

  const sb = supabaseEnv(deps.env);
  const provider = (deps.provider ?? providerFromEnv)(deps.env);
  if (!sb || !provider?.speakingFeedback) return json(503, {error: 'ai_not_configured'});

  const client = (deps.createClient ?? createUserClient)(sb, token);
  const userId = await verifyUser(client, token);
  if (!userId) return json(401, {error: 'unauthorized'});

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return json(400, {error: 'invalid_body'});
  }
  if (raw.length > MAX_BODY_BYTES) return json(413, {error: 'body_too_large'});
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, {error: 'invalid_json'});
  }
  const input = parseSpeakingInput(body);
  if (!input.ok) return json(400, {error: input.error});

  const allowance = await consumeAllowance(client, dailyLimit(deps.env.AI_DAILY_LIMIT), globalLimit(deps.env.AI_GLOBAL_DAILY_LIMIT));
  if ('error' in allowance) return json(503, {error: allowance.error === 'busy' ? 'ai_busy' : 'ai_unavailable'});
  if (!allowance.ok) {
    return json(429, {error: 'rate_limited', limit: allowance.limit, resetsAt: allowance.resetsAt});
  }

  try {
    const feedback = await provider.speakingFeedback(input.value, req.signal);
    return json(200, {feedback, usage: {used: allowance.used, limit: allowance.limit, resetsAt: allowance.resetsAt}});
  } catch (e) {
    await refundAllowance({
      client,
      ticket: allowance.ticket,
      userId,
      serviceKey: deps.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
      serviceClient: key => (deps.createServiceClient ?? createServiceClient)(sb, key),
    });
    if (e instanceof AiError) return json(e.status, {error: e.code});
    return json(502, {error: 'ai_unavailable'});
  }
}
