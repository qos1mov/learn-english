import {describe, expect, it, vi} from 'vitest';
import {ASR_MESSAGES, transcribeSpeech} from './speechClient';

const blob = new Blob([new Uint8Array(10)], {type: 'audio/webm'});
const withFetch = (res: Response | 'throw') =>
  vi.fn(async () => {
    if (res === 'throw') throw new TypeError('network');
    return res;
  }) as unknown as typeof fetch;

describe('speechClient', () => {
  it('sends nothing when the learner is not signed in', async () => {
    const f = withFetch(Response.json({text: 'x'}));
    expect(await transcribeSpeech(blob, 3, {fetchImpl: f, token: () => null})).toEqual({ok: false, error: 'not_signed_in'});
    expect(f).not.toHaveBeenCalled();
  });

  it('sends the token, audio type and whole seconds; returns words and the remaining quota', async () => {
    const f = withFetch(Response.json({text: 'I am Ali.', words: [{word: 'I', start: 0, end: 0.2}], segments: [], remainingToday: 29}));
    const r = await transcribeSpeech(blob, 2.3, {fetchImpl: f, token: () => 'tok'});
    expect(r).toEqual({ok: true, asr: {text: 'I am Ali.', words: [{word: 'I', start: 0, end: 0.2}], segments: []}, remainingToday: 29});
    const [, init] = (f as unknown as {mock: {calls: [string, RequestInit][]}}).mock.calls[0];
    expect(init.headers).toMatchObject({authorization: 'Bearer tok', 'content-type': 'audio/webm', 'x-audio-seconds': '3'});
  });

  it('maps server errors and network failure to known codes with Uzbek messages', async () => {
    const cases: [Response | 'throw', string][] = [
      [Response.json({error: 'quota_user'}, {status: 429}), 'quota_user'],
      [Response.json({error: 'not_configured'}, {status: 503}), 'not_configured'],
      [new Response('<html>', {status: 502}), 'provider_busy'],
      ['throw', 'offline'],
    ];
    for (const [res, code] of cases) {
      const r = await transcribeSpeech(blob, 3, {fetchImpl: withFetch(res), token: () => 'tok'});
      expect(r).toEqual({ok: false, error: code});
    }
    for (const msg of Object.values(ASR_MESSAGES)) expect(msg).toMatch(/[a-z]/);
    expect(ASR_MESSAGES.quota_user).toContain('Bugungi bepul limit tugadi');
  });
});
