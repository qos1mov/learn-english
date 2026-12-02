// @vitest-environment node
import type {SupabaseClient} from '@supabase/supabase-js';
import {describe, expect, it, vi} from 'vitest';
import {createOllamaProvider} from '../_lib/ollama.js';
import {handleSpeakingFeedback, type SpeakingHandlerDeps} from '../_lib/speakingHandler.js';
import {parseSpeakingInput, parseSpeakingModelFeedback} from '../_lib/validate.js';

const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.test-token-payload.signature';
const ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'pk_test',
  OLLAMA_API_KEY: 'test-key-do-not-leak',
  AI_DAILY_LIMIT: '10',
};
const TRANSCRIPT =
  'I live in Tashkent and what I really enjoy about my city is the mix of modern cafes and quiet parks where families gather in the evening.';
const BODY = {part: 'part1', prompt: 'What do you like most about your hometown?', transcript: TRANSCRIPT, durationSec: 25};

const criterion = (band: number) => ({
  band,
  summary: 'Good natural flow with occasional repetition.',
  summaryUz: "Nutqingiz ravon, lekin ba'zi so'zlar takrorlanadi.",
  tip: 'Use a wider range of linking phrases.',
});
const VALID = {
  criteria: {
    fluency: criterion(6.5),
    lexical: criterion(6),
    grammar: criterion(6),
    pronunciation: criterion(7),
  },
  band9SampleAnswer: 'What really stands out to me about Tashkent is its vibrant blend of tree-lined avenues and lively neighbourhood parks.',
  nextSteps: ['Add one specific example to support your point.', 'Vary your sentence openings.'],
};

const modelResponse = (content: string, status = 200) => new Response(JSON.stringify({message: {role: 'assistant', content}}), {status});

function fakeClient(opts: {user?: string | null; consume?: unknown; rpcError?: boolean} = {}) {
  const user = opts.user === undefined ? 'user-a' : opts.user;
  return {
    auth: {getUser: vi.fn(async () => (user ? {data: {user: {id: user}}, error: null} : {data: {user: null}, error: {message: 'invalid JWT'}}))},
    rpc: vi.fn(async () =>
      opts.rpcError
        ? {data: null, error: {message: 'db down'}}
        : {data: opts.consume ?? {ok: true, used: 1, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}, error: null},
    ),
  };
}

function deps(client: ReturnType<typeof fakeClient>, fetchImpl: typeof fetch, env: Record<string, string | undefined> = ENV): SpeakingHandlerDeps {
  return {
    env,
    createClient: () => client as unknown as SupabaseClient,
    provider: e => (e.OLLAMA_API_KEY ? createOllamaProvider({apiKey: e.OLLAMA_API_KEY, fetchImpl, timeoutMs: 2000}) : null),
  };
}

function request(body: unknown = BODY, auth: string | null = `Bearer ${TOKEN}`, method = 'POST') {
  const headers: Record<string, string> = {'content-type': 'application/json'};
  if (auth) headers.authorization = auth;
  return new Request('http://localhost/api/ai/speaking-feedback', {
    method,
    headers,
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
}

describe('POST /api/ai/speaking-feedback', () => {
  it('401 without a bearer token and never calls the model', async () => {
    const fetchImpl = vi.fn();
    const res = await handleSpeakingFeedback(request(BODY, null), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('401 when Supabase rejects the token', async () => {
    const fetchImpl = vi.fn();
    const res = await handleSpeakingFeedback(request(), deps(fakeClient({user: null}), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('405 for non-POST methods', async () => {
    const res = await handleSpeakingFeedback(request(undefined, `Bearer ${TOKEN}`, 'GET'), deps(fakeClient(), vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(405);
  });

  it('400 on malformed JSON, invalid part, or short transcript', async () => {
    const d = deps(fakeClient(), vi.fn() as unknown as typeof fetch);
    expect((await handleSpeakingFeedback(request('{bad'), d)).status).toBe(400);
    expect((await handleSpeakingFeedback(request({...BODY, part: 'part4'}), d)).status).toBe(400);
    const short = await handleSpeakingFeedback(request({...BODY, transcript: 'Too short.'}), d);
    expect(short.status).toBe(400);
    expect(await short.json()).toEqual({error: 'transcript_too_short'});
  });

  it('429 when daily allowance is exhausted', async () => {
    const fetchImpl = vi.fn();
    const client = fakeClient({consume: {ok: false, used: 10, limit: 10, resets_at: '2026-12-04T00:00:00+00:00'}});
    const res = await handleSpeakingFeedback(request(), deps(client, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('503 when OLLAMA_API_KEY is missing or allowance RPC fails', async () => {
    const missingKey = await handleSpeakingFeedback(
      request(),
      deps(fakeClient(), vi.fn() as unknown as typeof fetch, {...ENV, OLLAMA_API_KEY: undefined}),
    );
    expect(missingKey.status).toBe(503);
    expect(await missingKey.json()).toEqual({error: 'ai_not_configured'});

    const rpcErr = await handleSpeakingFeedback(request(), deps(fakeClient({rpcError: true}), vi.fn() as unknown as typeof fetch));
    expect(rpcErr.status).toBe(503);
  });

  it('502 and refunds allowance on upstream failure', async () => {
    const serviceClient = fakeClient();
    const fetchImpl = vi.fn(async () => new Response('bad', {status: 400}));
    const res = await handleSpeakingFeedback(request(), {
      ...deps(fakeClient(), fetchImpl as unknown as typeof fetch, {...ENV, SUPABASE_SERVICE_ROLE_KEY: 'srk_test'}),
      createServiceClient: () => serviceClient as unknown as SupabaseClient,
    });
    expect(res.status).toBe(502);
    expect(serviceClient.rpc).toHaveBeenCalledWith('le_ai_refund', {p_user_id: 'user-a'});
  });

  it('200 with validated speaking feedback and server-computed overall', async () => {
    const fetchImpl = vi.fn(async () => modelResponse('```json\n' + JSON.stringify({...VALID, overall: 9}) + '\n```'));
    const res = await handleSpeakingFeedback(request(), deps(fakeClient(), fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.feedback.estimate).toBe(true);
    // (6.5 + 6 + 6 + 7) / 4 = 6.375 -> rounded to nearest 0.5 = 6.5
    expect(body.feedback.overall).toBe(6.5);
    expect(body.feedback.criteria.pronunciation.band).toBe(7);
    expect(body.feedback.band9SampleAnswer).toContain('Tashkent');
    expect(body.usage).toEqual({used: 1, limit: 10, resetsAt: '2026-12-04T00:00:00+00:00'});
  });
});

describe('speaking validators', () => {
  it('validates speaking input bounds', () => {
    expect(parseSpeakingInput(BODY).ok).toBe(true);
    expect(parseSpeakingInput({...BODY, transcript: Array.from({length: 801}, () => 'word').join(' ')})).toEqual({
      ok: false,
      error: 'transcript_too_long',
    });
  });

  it('rejects malformed speaking model JSON', () => {
    expect(parseSpeakingModelFeedback(JSON.stringify({...VALID, band9SampleAnswer: ''}), 'm')).toBeNull();
    expect(parseSpeakingModelFeedback(JSON.stringify({...VALID, criteria: {...VALID.criteria, fluency: criterion(6.3)}}), 'm')).toBeNull();
  });
});
