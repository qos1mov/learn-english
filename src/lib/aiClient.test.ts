import {afterEach, describe, expect, it, vi} from 'vitest';
import {requestWritingFeedback} from './aiClient';

const req = {task: 'task1' as const, stage: 'A1' as const, prompt: 'Write one sentence about yourself.', essay: 'I am Ali and I am a student.'};
const deps = (fetchImpl: typeof fetch) => ({fetchImpl, mode: 'supabase' as never, token: () => 'test-token'});

describe('requestWritingFeedback error mapping', () => {
  afterEach(() => vi.useRealTimers());

  it('returns timeout (not network) when the client timer aborts the request', async () => {
    vi.useFakeTimers();
    const fetchImpl = ((_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      })) as unknown as typeof fetch;
    const pending = requestWritingFeedback(req, deps(fetchImpl));
    await vi.advanceTimersByTimeAsync(45_000);
    expect(await pending).toEqual({ok: false, error: 'timeout'});
  });

  it('maps a 504 from the server to timeout', async () => {
    const fetchImpl = (async () => new Response(JSON.stringify({error: 'ai_timeout'}), {status: 504, headers: {'content-type': 'application/json'}})) as unknown as typeof fetch;
    expect(await requestWritingFeedback(req, deps(fetchImpl))).toEqual({ok: false, error: 'timeout'});
  });

  it('maps a 502 with an HTML body to unavailable', async () => {
    const fetchImpl = (async () => new Response('<html>Bad gateway</html>', {status: 502, headers: {'content-type': 'text/html'}})) as unknown as typeof fetch;
    expect(await requestWritingFeedback(req, deps(fetchImpl))).toEqual({ok: false, error: 'unavailable'});
  });

  it('returns network only when fetch itself throws', async () => {
    const fetchImpl = (async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect(await requestWritingFeedback(req, deps(fetchImpl))).toEqual({ok: false, error: 'network'});
  });
});
