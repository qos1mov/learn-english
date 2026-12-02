// @vitest-environment node
import type {SupabaseClient} from '@supabase/supabase-js';
import {describe, expect, it, vi} from 'vitest';
import {handleWritingFeedback, type HandlerDeps} from '../_lib/handler.js';
import {createOllamaProvider} from '../_lib/ollama.js';
import {parseModelFeedback, parseWritingInput} from '../_lib/validate.js';

const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.test-token-payload.signature';
const ENV = {SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'pk_test', OLLAMA_API_KEY: 'test-key-do-not-leak', AI_DAILY_LIMIT: '10'};
const ESSAY = 'Some people believe that big cities offer better lives than villages. ' + Array.from({length: 70}, (_, i) => `point${i}`).join(' ') + '.';
const BODY = {task: 'task2', prompt: 'Is city life better than village life?', essay: ESSAY};

const criterion = (band: number) => ({
  band,
  summary: 'Clear position, but ideas need more support.',
  summaryUz: "Fikr aniq, lekin dalillar yetarli emas.",
  issues: [{quote: 'big cities offer better lives', problem: 'The claim is not supported.', fix: 'Add an example, e.g. access to hospitals.'}],
});
const VALID = {criteria: {taskResponse: criterion(6), coherence: criterion(6.5), lexical: criterion(6), grammar: criterion(5.5)}, nextSteps: ['Support each main idea with one example.', 'Vary sentence openings.']};

const modelResponse = (content: string, status = 200) => new Response(JSON.stringify({message: {role: 'assistant', content}}), {status});

function fakeClient(opts: {user?: string | null; consume?: unknown; rpcError?: boolean} = {}) {
  const user = opts.user === undefined ? 'user-a' : opts.user;
  return {
    auth: {getUser: vi.fn(async () => (user ? {data: {user: {id: user}}, error: null} : {data: {user: null}, error: {message: 'invalid JWT'}}))},
    rpc: vi.fn(async () => (opts.rpcError ? {data: null, error: {message: 'db down'}} : {data: opts.consume ?? {ok: true, used: 1, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}, error: null})),
  };
}

function deps(client: ReturnType<typeof fakeClient>, fetchImpl: typeof fetch, env: Record<string, string | undefined> = ENV): HandlerDeps {
  return {
    env,
    createClient: () => client as unknown as SupabaseClient,
    provider: e => (e.OLLAMA_API_KEY ? createOllamaProvider({apiKey: e.OLLAMA_API_KEY, fetchImpl, timeoutMs: 2000}) : null),
  };
}

function request(body: unknown = BODY, auth: string | null = `Bearer ${TOKEN}`, method = 'POST') {
  const headers: Record<string, string> = {'content-type': 'application/json'};
  if (auth) headers.authorization = auth;
  return new Request('http://localhost/api/ai/writing-feedback', {method, headers, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined});
}

describe('POST /api/ai/writing-feedback', () => {
  it('401 without a bearer token, and never calls the model', async () => {
    const fetchImpl = vi.fn();
    const res = await handleWritingFeedback(request(BODY, null), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('401 when Supabase rejects the token', async () => {
    const fetchImpl = vi.fn();
    const res = await handleWritingFeedback(request(), deps(fakeClient({user: null}), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('405 for other methods', async () => {
    const res = await handleWritingFeedback(request(undefined, `Bearer ${TOKEN}`, 'GET'), deps(fakeClient(), vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(405);
  });

  it('400 on a bad body', async () => {
    const d = deps(fakeClient(), vi.fn() as unknown as typeof fetch);
    expect((await handleWritingFeedback(request('{not json'), d)).status).toBe(400);
    expect((await handleWritingFeedback(request({...BODY, task: 'task3'}), d)).status).toBe(400);
    const short = await handleWritingFeedback(request({...BODY, essay: 'Too short essay.'}), d);
    expect(short.status).toBe(400);
    expect(await short.json()).toEqual({error: 'essay_too_short'});
  });

  it('429 when le_ai_consume says the allowance is used up', async () => {
    const fetchImpl = vi.fn();
    const client = fakeClient({consume: {ok: false, used: 10, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}});
    const res = await handleWritingFeedback(request(), deps(client, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});
    expect(client.rpc).toHaveBeenCalledWith('le_ai_take', {p_limit: 10, p_global_limit: 5000});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('never takes a user id from the body', async () => {
    const client = fakeClient();
    const fetchImpl = vi.fn(async () => modelResponse(JSON.stringify(VALID)));
    await handleWritingFeedback(request({...BODY, userId: 'user-b', user_id: 'user-b'}), deps(client, fetchImpl as unknown as typeof fetch));
    expect(client.rpc).toHaveBeenCalledWith('le_ai_take', {p_limit: 10, p_global_limit: 5000});
  });

  it('503 ai_not_configured with no OLLAMA_API_KEY', async () => {
    const res = await handleWritingFeedback(request(), deps(fakeClient(), vi.fn() as unknown as typeof fetch, {...ENV, OLLAMA_API_KEY: undefined}));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({error: 'ai_not_configured'});
  });

  it('502 ai_invalid_response on malformed model JSON, without echoing the upstream body or key', async () => {
    const fetchImpl = vi.fn(async () => modelResponse('Sure! Here is feedback: {"criteria": {"taskResponse": {"band": 11}}}'));
    const res = await handleWritingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({error: 'ai_invalid_response'});
    expect(text).not.toContain('test-key-do-not-leak');
    expect(text).not.toContain('Sure!');
  });

  it('200 with validated feedback; overall is computed on the server', async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-key-do-not-leak');
      const sent = JSON.parse(String(init.body));
      expect(sent.stream).toBe(false);
      expect(sent.format).toBeUndefined();
      return modelResponse('```json\n' + JSON.stringify({...VALID, overall: 9}) + '\n```');
    });
    const res = await handleWritingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.feedback.estimate).toBe(true);
    expect(body.feedback.overall).toBe(6);
    expect(body.feedback.criteria.grammar.band).toBe(5.5);
    expect(body.feedback.model).toBe('gpt-oss:120b');
    expect(body.usage).toEqual({used: 1, limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('retries once on a 500, then succeeds', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response('boom', {status: 500})).mockResolvedValueOnce(modelResponse(JSON.stringify(VALID)));
    const res = await handleWritingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not retry more than once', async () => {
    const fetchImpl = vi.fn(async () => new Response('boom', {status: 503}));
    const res = await handleWritingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(502);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not retry on a 4xx', async () => {
    const fetchImpl = vi.fn(async () => new Response('bad', {status: 400}));
    const res = await handleWritingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(502);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('503 when the allowance RPC fails', async () => {
    const res = await handleWritingFeedback(request(), deps(fakeClient({rpcError: true}), vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(503);
  });

  it('refunds the allowance when the provider fails and SUPABASE_SERVICE_ROLE_KEY is set', async () => {
    const serviceClient = fakeClient();
    const fetchImpl = vi.fn(async () => new Response('bad', {status: 400}));
    const res = await handleWritingFeedback(
      request(),
      {
        ...deps(fakeClient(), fetchImpl as unknown as typeof fetch, {...ENV, SUPABASE_SERVICE_ROLE_KEY: 'srk_test'}),
        createServiceClient: () => serviceClient as unknown as SupabaseClient,
      },
    );
    expect(res.status).toBe(502);
    expect(serviceClient.rpc).toHaveBeenCalledWith('le_ai_refund', {p_user_id: 'user-a'});
  });

  it('still returns the upstream 502 even if the refund RPC throws', async () => {
    const serviceClient = {rpc: vi.fn(async () => { throw new Error('db down'); })};
    const fetchImpl = vi.fn(async () => new Response('bad', {status: 400}));
    const res = await handleWritingFeedback(
      request(),
      {
        ...deps(fakeClient(), fetchImpl as unknown as typeof fetch, {...ENV, SUPABASE_SERVICE_ROLE_KEY: 'srk_test'}),
        createServiceClient: () => serviceClient as unknown as SupabaseClient,
      },
    );
    expect(res.status).toBe(502);
  });
});

describe('validators', () => {
  it('rejects half-band violations and missing criteria', () => {
    expect(parseModelFeedback(JSON.stringify({...VALID, criteria: {...VALID.criteria, lexical: criterion(6.3)}}), 'm')).toBeNull();
    const {grammar: _g, ...three} = VALID.criteria;
    expect(parseModelFeedback(JSON.stringify({...VALID, criteria: three}), 'm')).toBeNull();
    expect(parseModelFeedback(42, 'm')).toBeNull();
  });

  it('caps prompt length and essay word count', () => {
    expect(parseWritingInput({...BODY, prompt: 'x'.repeat(2001)})).toEqual({ok: false, error: 'invalid_prompt'});
    expect(parseWritingInput({...BODY, essay: Array.from({length: 1300}, () => 'w').join(' ')})).toEqual({ok: false, error: 'essay_too_long'});
    expect(parseWritingInput(BODY).ok).toBe(true);
  });

  it('preserves optional band9Rewrite on issues and rejects non-string values', () => {
    const withRewrite = {
      ...VALID,
      criteria: {
        ...VALID.criteria,
        lexical: {
          band: 6,
          summary: 'ok',
          summaryUz: 'yaxshi',
          issues: [{quote: 'big cities', problem: 'repetitive', fix: 'use metropolitan areas', band9Rewrite: 'Major metropolitan hubs offer superior healthcare.'}],
        },
      },
    };
    const parsed = parseModelFeedback(JSON.stringify(withRewrite), 'm');
    expect(parsed?.criteria.lexical.issues[0].band9Rewrite).toBe('Major metropolitan hubs offer superior healthcare.');

    const badRewrite = {
      ...VALID,
      criteria: {
        ...VALID.criteria,
        lexical: {band: 6, summary: 'ok', summaryUz: 'yaxshi', issues: [{quote: 'q', problem: 'p', fix: 'f', band9Rewrite: 123}]},
      },
    };
    expect(parseModelFeedback(JSON.stringify(badRewrite), 'm')).toBeNull();
  });
});
