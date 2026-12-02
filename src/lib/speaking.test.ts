import {
  canSubmitSpeaking,
  countWords,
  formatClock,
  isSpeakingFeedback,
  paceLabel,
  requestSpeakingFeedback,
  wordsPerMinute,
  type SpeakingFeedback,
} from './speaking';

const crit = {band: 7, summary: 'Natural flow with minor hesitation.', summaryUz: 'Nutq ravon, kichik pauzalar bor.', tip: 'Use fewer fillers.'};
const validFeedback: SpeakingFeedback = {
  criteria: {fluency: crit, lexical: crit, grammar: crit, pronunciation: crit},
  overall: 7,
  band9SampleAnswer: 'What really stands out to me about my hometown is how green and walkable the centre has become.',
  nextSteps: ['Extend answers with one concrete example.', 'Use more varied discourse markers.'],
  model: 'gpt-oss:120b',
  estimate: true,
};

const words = (n: number) => Array.from({length: n}, () => 'word').join(' ');
const res = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), {status});

describe('speaking helpers', () => {
  it('counts words and calculates speaking pace', () => {
    expect(countWords('')).toBe(0);
    expect(countWords("I've lived in a fast-growing city for 5 years.")).toBe(9);
    expect(wordsPerMinute(120, 60)).toBe(120);
    expect(wordsPerMinute(0, 60)).toBe(0);
    expect(wordsPerMinute(50, 0)).toBe(0);
    expect(paceLabel(0)).toBe('No pace yet');
    expect(paceLabel(80)).toBe('Slow / deliberate');
    expect(paceLabel(130)).toBe('Natural IELTS pace');
    expect(paceLabel(170)).toBe('Fast');
  });

  it('formats clock and enforces 15 to 800 words', () => {
    expect(formatClock(125)).toBe('02:05');
    expect(formatClock(-3)).toBe('00:00');
    expect(canSubmitSpeaking(words(14))).toBe(false);
    expect(canSubmitSpeaking(words(15))).toBe(true);
    expect(canSubmitSpeaking(words(801))).toBe(false);
  });

  it('validates SpeakingFeedback strictly', () => {
    expect(isSpeakingFeedback(validFeedback)).toBe(true);
    expect(isSpeakingFeedback({...validFeedback, band9SampleAnswer: '   '})).toBe(false);
    expect(isSpeakingFeedback({...validFeedback, criteria: {...validFeedback.criteria, fluency: {...crit, band: 7.3}}})).toBe(false);
    expect(isSpeakingFeedback(null)).toBe(false);
  });
});

describe('requestSpeakingFeedback', () => {
  const req = {part: 'part1' as const, prompt: 'Tell me about your hometown.', transcript: words(25), durationSec: 20};

  it('never calls the API in demo mode', async () => {
    const fetchImpl = vi.fn();
    expect(await requestSpeakingFeedback(req, {mode: 'fake', fetchImpl})).toEqual({ok: false, error: 'demo'});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('asks to sign in without a token', async () => {
    expect(await requestSpeakingFeedback(req, {mode: 'supabase', token: () => null})).toEqual({ok: false, error: 'unauthorized'});
  });

  it('maps 429, 503, invalid replies and 200', async () => {
    const base = {mode: 'supabase' as const, token: () => 'tok'};
    expect(await requestSpeakingFeedback(req, {...base, fetchImpl: res(429, {error: 'rate_limited', limit: 10, resetsAt: '2026-12-04T00:00:00Z'})})).toEqual({
      ok: false,
      error: 'rate_limited',
      limit: 10,
      resetsAt: '2026-12-04T00:00:00Z',
    });
    expect(await requestSpeakingFeedback(req, {...base, fetchImpl: res(503, {error: 'ai_not_configured'})})).toEqual({ok: false, error: 'not_configured'});
    expect(await requestSpeakingFeedback(req, {...base, fetchImpl: res(200, {feedback: {overall: 9}})})).toEqual({ok: false, error: 'invalid_response'});
    const ok = await requestSpeakingFeedback(req, {...base, fetchImpl: res(200, {feedback: validFeedback})});
    expect(ok).toEqual({ok: true, feedback: validFeedback, usage: undefined});
  });
});
