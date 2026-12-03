// @vitest-environment node
import {describe, expect, it, vi} from 'vitest';
import {transcribe, type TranscribeEnv} from '../speech/transcribe';

interface Opts {user?: boolean; take?: unknown; groq?: Response | 'throw'; groqKey?: string | null}

function setup(o: Opts = {}) {
  const calls: {url: string; init?: RequestInit}[] = [];
  const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const u = String(url);
    calls.push({url: u, init});
    if (u.endsWith('/auth/v1/user')) return new Response('{}', {status: o.user === false ? 401 : 200});
    if (u.endsWith('/rpc/le_asr_take')) return Response.json(o.take ?? {ok: true, ticket: 't1', remaining: 29});
    if (u.endsWith('/rpc/le_asr_refund')) return Response.json(true);
    if (o.groq === 'throw') throw new TypeError('network');
    return (
      o.groq ??
      Response.json({text: ' I am Ali. ', words: [{word: 'I', start: 0, end: 0.2}], segments: [{start: 0, end: 1, avg_logprob: -0.2, no_speech_prob: 0.01}]})
    );
  }) as unknown as typeof fetch;
  const env: TranscribeEnv = {supabaseUrl: 'https://x.supabase.co', supabaseKey: 'pk', groqKey: o.groqKey === null ? undefined : 'gk', fetchImpl};
  return {calls, env, hit: (s: string) => calls.filter(c => c.url.endsWith(s)).length};
}

const req = (o: {auth?: boolean; type?: string; seconds?: string; bytes?: number} = {}) =>
  new Request('https://app.test/api/speech/transcribe', {
    method: 'POST',
    headers: {...(o.auth === false ? {} : {authorization: 'Bearer tok'}), 'content-type': o.type ?? 'audio/webm;codecs=opus', 'x-audio-seconds': o.seconds ?? '4'},
    body: new Uint8Array(o.bytes ?? 1000),
  });

const body = async (r: Response) => (await r.json()) as Record<string, unknown>;

describe('POST /api/speech/transcribe', () => {
  it('needs a token, and a token Supabase accepts', async () => {
    const a = setup();
    expect((await transcribe(req({auth: false}), a.env)).status).toBe(401);
    const b = setup({user: false});
    const r = await transcribe(req(), b.env);
    expect(r.status).toBe(401);
    expect(await body(r)).toEqual({error: 'unauthorized'});
    expect(b.hit('/rpc/le_asr_take')).toBe(0);
  });

  it('answers 503 not_configured without the Groq key and takes no quota', async () => {
    const s = setup({groqKey: null});
    const r = await transcribe(req(), s.env);
    expect(r.status).toBe(503);
    expect(await body(r)).toEqual({error: 'not_configured'});
    expect(s.hit('/rpc/le_asr_take')).toBe(0);
  });

  it('rejects long, large and non-audio uploads before taking quota', async () => {
    const s = setup();
    expect((await transcribe(req({seconds: '31'}), s.env)).status).toBe(413);
    expect((await transcribe(req({bytes: 2 * 1024 * 1024 + 1}), s.env)).status).toBe(413);
    expect((await transcribe(req({type: 'text/plain'}), s.env)).status).toBe(415);
    expect((await transcribe(req({seconds: 'x'}), s.env)).status).toBe(400);
    expect(s.hit('/rpc/le_asr_take')).toBe(0);
  });

  it('maps the learner and the app daily caps to 429 without calling Groq', async () => {
    const u = setup({take: {ok: false, reason: 'quota_user', remaining: 0}});
    const ru = await transcribe(req(), u.env);
    expect(ru.status).toBe(429);
    expect(await body(ru)).toEqual({error: 'quota_user', remainingToday: 0});
    const g = setup({take: {ok: false, reason: 'quota_global', remaining: 12}});
    expect(await body(await transcribe(req(), g.env))).toEqual({error: 'quota_global', remainingToday: 12});
    expect(u.hit('/audio/transcriptions') + g.hit('/audio/transcriptions')).toBe(0);
  });

  it('gives the quota back when the provider fails or is unreachable', async () => {
    for (const groq of [new Response('oops', {status: 500}), new Response('{}', {status: 429}), 'throw' as const]) {
      const s = setup({groq});
      const r = await transcribe(req(), s.env);
      expect(r.status).toBe(503);
      expect(await body(r)).toEqual({error: 'provider_busy'});
      expect(s.hit('/rpc/le_asr_refund')).toBe(1);
    }
  });

  it('sends English, temperature 0, word timestamps and no prompt; returns words and segments', async () => {
    const s = setup();
    const r = await transcribe(req(), s.env);
    expect(r.status).toBe(200);
    expect(await body(r)).toEqual({
      text: 'I am Ali.',
      words: [{word: 'I', start: 0, end: 0.2}],
      segments: [{start: 0, end: 1, avg_logprob: -0.2, no_speech_prob: 0.01}],
      remainingToday: 29,
    });
    const call = s.calls.find(c => c.url.endsWith('/audio/transcriptions'))!;
    const form = call.init!.body as FormData;
    expect(form.get('model')).toBe('whisper-large-v3-turbo');
    expect(form.get('language')).toBe('en');
    expect(form.get('temperature')).toBe('0');
    expect(form.get('prompt')).toBeNull();
    expect(form.getAll('timestamp_granularities[]')).toEqual(['word', 'segment']);
    expect(s.hit('/rpc/le_asr_refund')).toBe(0);
  });
});
