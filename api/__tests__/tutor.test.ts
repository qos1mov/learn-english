// @vitest-environment node
import type {SupabaseClient} from '@supabase/supabase-js';
import {describe, expect, it, vi} from 'vitest';
import {buildTutorSystemPrompt, handleTutor, parseTutorInput, type TutorHandlerDeps} from '../_lib/tutorHandler.js';

const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.test-token-payload.signature';
const ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'pk_test',
  SUPABASE_SERVICE_ROLE_KEY: 'srk_test',
  OLLAMA_API_KEY: 'test-key-do-not-leak',
  AI_DAILY_LIMIT: '10',
};

const BODY = {
  message: 'Present Simple qoidasini sodda tushuntir',
  history: [{role: 'user', content: 'Salom'}, {role: 'assistant', content: 'Salom! Qanday yordam beray?'}],
  context: {
    level: 'A2',
    accuracyPercent: 72,
    activeMinutes: 8,
    recentMistakes: ['He go to school -> He goes to school'],
  },
};

const modelResponse = (content: string, status = 200) =>
  new Response(JSON.stringify({message: {role: 'assistant', content}}), {status});

function fakeClient(opts: {user?: string | null; consume?: unknown; rpcError?: boolean} = {}) {
  const user = opts.user === undefined ? 'user-a' : opts.user;
  return {
    auth: {
      getUser: vi.fn(async () =>
        user ? {data: {user: {id: user}}, error: null} : {data: {user: null}, error: {message: 'invalid JWT'}},
      ),
    },
    rpc: vi.fn(async () =>
      opts.rpcError
        ? {data: null, error: {message: 'db down'}}
        : {data: opts.consume ?? {ok: true, used: 1, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}, error: null},
    ),
  };
}

function deps(
  client: ReturnType<typeof fakeClient>,
  fetchImpl: typeof fetch,
  env: Record<string, string | undefined> = ENV,
  serviceClient?: ReturnType<typeof fakeClient>,
): TutorHandlerDeps {
  return {
    env,
    createClient: () => client as unknown as SupabaseClient,
    createServiceClient: () => (serviceClient ?? client) as unknown as SupabaseClient,
    fetchImpl,
    timeoutMs: 2000,
  };
}

function request(body: unknown = BODY, auth: string | null = `Bearer ${TOKEN}`, method = 'POST') {
  const headers: Record<string, string> = {'content-type': 'application/json'};
  if (auth) headers.authorization = auth;
  return new Request('http://localhost/api/ai/tutor', {
    method,
    headers,
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
}

describe('POST /api/ai/tutor', () => {
  it('returns 405 for non-POST methods', async () => {
    const res = await handleTutor(request(undefined, `Bearer ${TOKEN}`, 'GET'), deps(fakeClient(), vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(405);
  });

  it('returns 401 without a bearer token and never calls the model', async () => {
    const fetchImpl = vi.fn();
    const res = await handleTutor(request(BODY, null), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns 401 when Supabase rejects the token', async () => {
    const fetchImpl = vi.fn();
    const res = await handleTutor(request(), deps(fakeClient({user: null}), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns 503 ai_not_configured when OLLAMA_API_KEY is absent', async () => {
    const fetchImpl = vi.fn();
    const res = await handleTutor(
      request(),
      deps(fakeClient(), fetchImpl as unknown as typeof fetch, {...ENV, OLLAMA_API_KEY: ''}),
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({error: 'ai_not_configured'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns 400 on invalid JSON, empty message, or invalid context', async () => {
    const d = deps(fakeClient(), vi.fn() as unknown as typeof fetch);
    expect((await handleTutor(request('{bad'), d)).status).toBe(400);
    expect((await handleTutor(request({...BODY, message: '   '}), d)).status).toBe(400);
    expect((await handleTutor(request({...BODY, context: {level: '', accuracyPercent: 50, activeMinutes: 5, recentMistakes: []}}), d)).status).toBe(400);
  });

  it('returns 429 when daily allowance is exhausted', async () => {
    const fetchImpl = vi.fn();
    const client = fakeClient({consume: {ok: false, used: 10, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}});
    const res = await handleTutor(request(), deps(client, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns 200 with reply, model, and usage, and includes Uzbek + 80% deterministic rule in system prompt', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}'));
      return modelResponse('Present Simple har doim takrorlanadigan ishlar uchun ishlatiladi. Mashq: He ___ (play) football.');
    });

    const res = await handleTutor(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.reply).toContain('Present Simple');
    expect(data.usage).toEqual({used: 1, limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});

    const messages = (capturedBody?.messages ?? []) as Array<{role: string; content: string}>;
    expect(messages[0]?.role).toBe('system');
    expect(messages[0]?.content).toContain('Uzbek');
    expect(messages[0]?.content).toContain('80%');
    expect(messages[0]?.content).toContain('A2');
    expect(messages[0]?.content).toContain('He go to school -> He goes to school');
  });

  it('refunds allowance when upstream Ollama fails', async () => {
    const serviceClient = fakeClient();
    const fetchImpl = vi.fn(async () => new Response('upstream error', {status: 500}));
    const res = await handleTutor(
      request(),
      deps(fakeClient(), fetchImpl as unknown as typeof fetch, ENV, serviceClient),
    );
    expect(res.status).toBe(502);
    expect(serviceClient.rpc).toHaveBeenCalledWith('le_ai_refund', {p_user_id: 'user-a'});
  });
});

describe('tutorInput & systemPrompt helpers', () => {
  it('validates and trims tutor input', () => {
    const parsed = parseTutorInput(BODY);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.context.level).toBe('A2');
      expect(parsed.value.history).toHaveLength(2);
    }
  });

  it('mentions deterministic 80% rule in system prompt', () => {
    const prompt = buildTutorSystemPrompt(BODY.context);
    expect(prompt).toContain('NEVER decide');
    expect(prompt).toContain('80%');
  });
});
