/**
 * POST /api/speech/transcribe: one short English answer to text with Groq Whisper (whisper-large-v3-turbo).
 * The learner's Supabase token is verified; the daily quota is taken in the database before the provider call
 * and given back when the provider fails. The target sentence is never sent as a prompt, so mispronounced
 * words are not silently corrected. Audio and keys are never logged or stored.
 */
export interface TranscribeEnv {
  supabaseUrl?: string;
  supabaseKey?: string;
  groqKey?: string;
  fetchImpl?: typeof fetch;
}

const GROQ_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SECONDS = 30;
const EXT: Record<string, string> = {webm: 'webm', ogg: 'ogg', mp4: 'mp4', mpeg: 'mp3', wav: 'wav', 'x-wav': 'wav', m4a: 'm4a'};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

interface Take {ok?: boolean; reason?: string; remaining?: number; ticket?: string}

export async function transcribe(req: Request, env: TranscribeEnv): Promise<Response> {
  if (req.method !== 'POST') return json(405, {error: 'method_not_allowed'});
  const f = env.fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  const {supabaseUrl, supabaseKey, groqKey} = env;
  if (!supabaseUrl || !supabaseKey) return json(503, {error: 'not_configured'});

  const token = /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1];
  if (!token) return json(401, {error: 'unauthorized'});
  const asUser = {apikey: supabaseKey, authorization: `Bearer ${token}`};
  const user = await f(`${supabaseUrl}/auth/v1/user`, {headers: asUser}).catch(() => null);
  if (!user?.ok) return json(401, {error: 'unauthorized'});
  if (!groqKey) return json(503, {error: 'not_configured'});

  const type = (req.headers.get('content-type') ?? '').split(';')[0].trim();
  const ext = EXT[type.replace(/^audio\//, '')];
  if (!type.startsWith('audio/') || !ext) return json(415, {error: 'bad_audio'});
  const seconds = Math.ceil(Number(req.headers.get('x-audio-seconds')));
  if (!Number.isFinite(seconds) || seconds < 1) return json(400, {error: 'bad_audio'});
  if (seconds > MAX_SECONDS) return json(413, {error: 'too_long'});
  const audio = await req.arrayBuffer();
  if (audio.byteLength === 0) return json(400, {error: 'bad_audio'});
  if (audio.byteLength > MAX_BYTES) return json(413, {error: 'too_long'});

  const rpc = (fn: string, body: unknown) =>
    f(`${supabaseUrl}/rest/v1/rpc/${fn}`, {method: 'POST', headers: {...asUser, 'content-type': 'application/json'}, body: JSON.stringify(body)});
  const takeRes = await rpc('le_asr_take', {p_seconds: seconds}).catch(() => null);
  if (!takeRes?.ok) return json(503, {error: 'provider_busy'});
  const take = (await takeRes.json().catch(() => ({}))) as Take;
  if (!take.ok) {
    return json(429, {error: take.reason === 'quota_user' ? 'quota_user' : 'quota_global', remainingToday: take.remaining ?? 0});
  }
  const busy = async () => {
    await rpc('le_asr_refund', {p_ticket: take.ticket}).catch(() => undefined);
    return json(503, {error: 'provider_busy'});
  };

  const form = new FormData();
  form.append('file', new Blob([audio], {type}), `speech.${ext}`);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('language', 'en');
  form.append('temperature', '0');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  form.append('timestamp_granularities[]', 'segment');

  let res: Response;
  try {
    res = await f(GROQ_URL, {method: 'POST', headers: {authorization: `Bearer ${groqKey}`}, body: form, signal: AbortSignal.timeout(25_000)});
  } catch {
    return busy();
  }
  if (!res.ok) return busy();
  const data = (await res.json().catch(() => null)) as {text?: unknown; words?: unknown; segments?: unknown} | null;
  if (!data || typeof data.text !== 'string') return busy();

  const words = (Array.isArray(data.words) ? (data.words as Record<string, unknown>[]) : [])
    .filter(w => typeof w?.word === 'string')
    .map(w => ({word: String(w.word), start: num(w.start), end: num(w.end)}));
  const segments = (Array.isArray(data.segments) ? (data.segments as Record<string, unknown>[]) : []).map(s => ({
    start: num(s?.start),
    end: num(s?.end),
    avg_logprob: num(s?.avg_logprob),
    no_speech_prob: num(s?.no_speech_prob),
  }));
  return json(200, {text: data.text.trim(), words, segments, remainingToday: take.remaining ?? 0});
}

export function POST(req: Request): Promise<Response> {
  return transcribe(req, {
    supabaseUrl: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
    supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    groqKey: process.env.GROQ_API_KEY,
  });
}
