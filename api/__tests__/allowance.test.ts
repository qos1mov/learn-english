// @vitest-environment node
import type {SupabaseClient} from '@supabase/supabase-js';
import {describe, expect, it, vi} from 'vitest';
import {consumeAllowance, globalLimit, refundAllowance} from '../_lib/rateLimit.js';
import {handleTutor, type TutorHandlerDeps} from '../_lib/tutorHandler.js';

const TICKET = '11111111-2222-4333-8444-555555555555';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.test-token-payload.signature';
const ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'pk_test',
  OLLAMA_API_KEY: 'test-key-do-not-leak',
  AI_DAILY_LIMIT: '10',
};
const BODY = {message: 'Salom', history: [], context: {level: 'A1', accuracyPercent: null, activeMinutes: 3, recentMistakes: []}};

type Rpc = (name: string, args: Record<string, unknown>) => Promise<{data: unknown; error: unknown}>;

function client(rpcImpl: Rpc, user: string | null = 'user-a') {
  return {
    auth: {getUser: vi.fn(async () => (user ? {data: {user: {id: user}}, error: null} : {data: {user: null}, error: {message: 'bad'}}))},
    rpc: vi.fn(rpcImpl),
  };
}

const takeOk: Rpc = async name => {
  if (name === 'le_ai_take') return {data: {ok: true, used: 1, limit: 10, resets_at: 'r', ticket: TICKET}, error: null};
  if (name === 'le_ai_release') return {data: true, error: null};
  return {data: null, error: {message: 'unexpected ' + name}};
};

function request(body: unknown = BODY) {
  return new Request('http://localhost/api/ai/tutor', {
    method: 'POST',
    headers: {'content-type': 'application/json', authorization: `Bearer ${TOKEN}`},
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function deps(c: ReturnType<typeof client>, fetchImpl: typeof fetch, env: Record<string, string | undefined> = ENV, timeoutMs = 2000): TutorHandlerDeps {
  const service = client(async () => ({data: null, error: null}));
  return {
    env,
    createClient: () => c as unknown as SupabaseClient,
    createServiceClient: () => service as unknown as SupabaseClient,
    fetchImpl,
    timeoutMs,
  };
}

describe('consumeAllowance', () => {
  it('returns the ticket from le_ai_take', async () => {
    const c = client(takeOk);
    const r = await consumeAllowance(c as unknown as SupabaseClient, 10, 100);
    expect(r).toEqual({ok: true, used: 1, limit: 10, resetsAt: 'r', ticket: TICKET});
    expect(c.rpc).toHaveBeenCalledWith('le_ai_take', {p_limit: 10, p_global_limit: 100});
  });

  it('reports busy when the global cap is reached', async () => {
    const c = client(async () => ({data: {ok: false, reason: 'global', used: 0, limit: 10}, error: null}));
    expect(await consumeAllowance(c as unknown as SupabaseClient, 10)).toEqual({ok: false, error: 'busy'});
  });

  it('falls back to le_ai_consume when le_ai_take is not deployed', async () => {
    const c = client(async name =>
      name === 'le_ai_take' ? {data: null, error: {message: 'function does not exist'}} : {data: {ok: true, used: 3, limit: 10, resets_at: 'r'}, error: null},
    );
    const r = await consumeAllowance(c as unknown as SupabaseClient, 10);
    expect(r).toEqual({ok: true, used: 3, limit: 10, resetsAt: 'r', ticket: null});
  });

  it('ignores a malformed ticket', async () => {
    const c = client(async () => ({data: {ok: true, used: 1, limit: 10, resets_at: 'r', ticket: 'not-a-uuid'}, error: null}));
    const r = await consumeAllowance(c as unknown as SupabaseClient, 10);
    expect(r.ok && 'ticket' in r ? r.ticket : 'x').toBeNull();
  });

  it('is unavailable when both RPCs fail or throw', async () => {
    const failing = client(async () => ({data: null, error: {message: 'down'}}));
    expect(await consumeAllowance(failing as unknown as SupabaseClient, 10)).toEqual({ok: false, error: 'unavailable'});
    const throwing = client(async () => {
      throw new Error('net');
    });
    expect(await consumeAllowance(throwing as unknown as SupabaseClient, 10)).toEqual({ok: false, error: 'unavailable'});
  });
});

describe('refundAllowance', () => {
  it('releases the ticket with the learner client and needs no service key', async () => {
    const c = client(takeOk);
    const serviceClient = vi.fn();
    const ok = await refundAllowance({client: c as unknown as SupabaseClient, ticket: TICKET, userId: 'user-a', serviceClient});
    expect(ok).toBe(true);
    expect(c.rpc).toHaveBeenCalledWith('le_ai_release', {p_ticket: TICKET});
    expect(serviceClient).not.toHaveBeenCalled();
  });

  it('uses the legacy service-role refund only without a ticket', async () => {
    const service = client(async () => ({data: null, error: null}));
    const ok = await refundAllowance({
      client: client(takeOk) as unknown as SupabaseClient,
      ticket: null,
      userId: 'user-a',
      serviceKey: 'srk',
      serviceClient: () => service as unknown as SupabaseClient,
    });
    expect(ok).toBe(true);
    expect(service.rpc).toHaveBeenCalledWith('le_ai_refund', {p_user_id: 'user-a'});
  });

  it('returns false and never throws when no refund path works', async () => {
    const throwing = client(async () => {
      throw new Error('net');
    });
    expect(await refundAllowance({client: throwing as unknown as SupabaseClient, ticket: TICKET, userId: 'u', serviceClient: vi.fn()})).toBe(false);
  });
});

describe('globalLimit', () => {
  it('parses and bounds the env value', () => {
    expect(globalLimit('250')).toBe(250);
    expect(globalLimit('0')).toBe(5000);
    expect(globalLimit('abc')).toBe(5000);
    expect(globalLimit(undefined)).toBe(5000);
  });
});

describe('tutor handler allowance paths', () => {
  it('503 ai_not_configured consumes no allowance', async () => {
    const c = client(takeOk);
    const fetchImpl = vi.fn();
    const res = await handleTutor(request(), deps(c, fetchImpl as unknown as typeof fetch, {...ENV, OLLAMA_API_KEY: undefined}));
    expect(res.status).toBe(503);
    expect(c.rpc).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('413 on an oversized body consumes no allowance', async () => {
    const c = client(takeOk);
    const res = await handleTutor(request('x'.repeat(70_000)), deps(c, vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(413);
    expect(c.rpc).not.toHaveBeenCalled();
  });

  it('400 on an over-long message consumes no allowance', async () => {
    const c = client(takeOk);
    const res = await handleTutor(request({...BODY, message: 'a'.repeat(2_001)}), deps(c, vi.fn() as unknown as typeof fetch));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({error: 'message_too_long'});
    expect(c.rpc).not.toHaveBeenCalled();
  });

  it('503 ai_busy when the global cap is reached, without calling the model', async () => {
    const c = client(async () => ({data: {ok: false, reason: 'global'}, error: null}));
    const fetchImpl = vi.fn();
    const res = await handleTutor(request(), deps(c, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({error: 'ai_busy'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('provider failure refunds through the ticket with no service key configured', async () => {
    const c = client(takeOk);
    const fetchImpl = vi.fn(async () => new Response('boom', {status: 500}));
    const res = await handleTutor(request(), deps(c, fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toEqual({error: 'ai_unavailable'});
    expect(JSON.stringify(body)).not.toContain('boom');
    expect(c.rpc).toHaveBeenCalledWith('le_ai_release', {p_ticket: TICKET});
  });

  it('a provider timeout returns 504 and refunds', async () => {
    const c = client(takeOk);
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const res = await handleTutor(request(), deps(c, fetchImpl as unknown as typeof fetch, ENV, 30));
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({error: 'ai_timeout'});
    expect(c.rpc).toHaveBeenCalledWith('le_ai_release', {p_ticket: TICKET});
  });

  it('the error body never contains the API key', async () => {
    const c = client(takeOk);
    const fetchImpl = vi.fn(async () => new Response('key test-key-do-not-leak rejected', {status: 401}));
    const res = await handleTutor(request(), deps(c, fetchImpl as unknown as typeof fetch));
    expect(await res.text()).not.toContain('test-key-do-not-leak');
  });
});
