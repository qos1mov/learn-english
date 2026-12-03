import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createOllamaProvider, TIMEOUT_MS, TOTAL_BUDGET_MS} from '../_lib/ollama.js';

const input = {task: 'task1' as const, stage: 'A1' as const, prompt: 'Write one sentence about yourself.', essay: 'I am Ali and I am a student.'};

describe('ollama provider time budget', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps the whole budget below the 45 s client timer and the 60 s Vercel limit', () => {
    expect(TIMEOUT_MS).toBeLessThan(TOTAL_BUDGET_MS);
    expect(TOTAL_BUDGET_MS).toBeLessThan(45_000);
  });

  it('retries a fast 5xx exactly once inside the budget, then fails as ai_unavailable 502', async () => {
    const fetchImpl = vi.fn(async () => new Response('boom', {status: 500}));
    const provider = createOllamaProvider({apiKey: 'test', fetchImpl: fetchImpl as unknown as typeof fetch});
    const p = provider.writingFeedback(input).catch(e => e);
    await vi.advanceTimersByTimeAsync(1_000);
    const err = await p;
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(err).toMatchObject({code: 'ai_unavailable', status: 502});
  });

  it('returns ai_timeout 504 after one attempt hits its timer, with no retry', async () => {
    const fetchImpl = vi.fn((_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }));
    const provider = createOllamaProvider({apiKey: 'test', fetchImpl: fetchImpl as unknown as typeof fetch});
    const p = provider.writingFeedback(input).catch(e => e);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 10);
    const err = await p;
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(err).toMatchObject({code: 'ai_timeout', status: 504});
  });

  it('worst case (slow 5xx, then a hanging retry) still finishes inside the total budget', async () => {
    const start = Date.now();
    let calls = 0;
    const fetchImpl = vi.fn((_url: unknown, init?: RequestInit) => {
      calls++;
      if (calls === 1) return new Promise<Response>(resolve => setTimeout(() => resolve(new Response('slow', {status: 503})), TIMEOUT_MS - 100));
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    });
    const provider = createOllamaProvider({apiKey: 'test', fetchImpl: fetchImpl as unknown as typeof fetch});
    let settledAt = -1;
    const p = provider.writingFeedback(input).catch(e => e).finally(() => { settledAt = Date.now() - start; });
    await vi.advanceTimersByTimeAsync(TOTAL_BUDGET_MS);
    const err = await p;
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(err).toMatchObject({code: 'ai_timeout', status: 504});
    expect(settledAt).toBeGreaterThan(0);
    expect(settledAt).toBeLessThanOrEqual(TOTAL_BUDGET_MS);
  });
});
