/** Browser side of POST /api/speech/transcribe: sends one recording with the learner's session token. */
import {serverMode} from '../server/index';
import {getLearnerSession, isSessionValid} from '../state/session';
import type {AsrResult} from './pronunciation';

export const TRANSCRIBE_ENDPOINT = '/api/speech/transcribe';
export const ASR_DAILY_LIMIT = 30;

export type TranscribeError = 'not_signed_in' | 'not_configured' | 'quota_user' | 'quota_global' | 'provider_busy' | 'too_long' | 'unauthorized' | 'offline';
export type TranscribeResult = {ok: true; asr: AsrResult; remainingToday: number} | {ok: false; error: TranscribeError};

export const ASR_MESSAGES: Record<TranscribeError, string> = {
  not_signed_in: 'Talaffuzni tekshirish uchun hisobingizga kiring. Hozircha o‘zingiz tekshiring.',
  not_configured: 'Talaffuz tekshiruvi hozir yoqilmagan. Yozuvni tinglab, o‘zingiz tekshiring.',
  quota_user: 'Bugungi bepul limit tugadi. Ertaga qayta urinib ko‘ring yoki o‘zingiz tekshiring.',
  quota_global: 'Bugungi bepul limit tugadi. Ertaga qayta urinib ko‘ring yoki o‘zingiz tekshiring.',
  provider_busy: 'Xizmat hozir band. Birozdan keyin qayta urinib ko‘ring.',
  too_long: 'Yozuv juda uzun. 30 soniyagacha gapiring.',
  unauthorized: 'Kirish muddati tugagan. Qayta kiring.',
  offline: 'Internet yo‘q. Yozuvni tinglab, o‘zingiz tekshiring.',
};

export interface TranscribeDeps {
  fetchImpl?: typeof fetch;
  token?: () => string | null;
}

function sessionToken(): string | null {
  if (serverMode !== 'supabase') return null;
  const s = getLearnerSession();
  return isSessionValid(s) ? s.token : null;
}

const KNOWN = new Set<TranscribeError>(['not_configured', 'quota_user', 'quota_global', 'provider_busy', 'too_long', 'unauthorized']);

export async function transcribeSpeech(audio: Blob, seconds: number, deps: TranscribeDeps = {}): Promise<TranscribeResult> {
  const token = (deps.token ?? sessionToken)();
  if (!token) return {ok: false, error: 'not_signed_in'};
  const doFetch = deps.fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  let res: Response;
  try {
    res = await doFetch(TRANSCRIBE_ENDPOINT, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': audio.type || 'audio/webm', 'x-audio-seconds': String(Math.max(1, Math.ceil(seconds)))},
      body: audio,
    });
  } catch {
    return {ok: false, error: 'offline'};
  }
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (res.ok && data && typeof data.text === 'string') {
    return {
      ok: true,
      asr: {text: data.text, words: Array.isArray(data.words) ? (data.words as AsrResult['words']) : [], segments: Array.isArray(data.segments) ? (data.segments as AsrResult['segments']) : []},
      remainingToday: typeof data.remainingToday === 'number' ? data.remainingToday : 0,
    };
  }
  const code = data?.error as TranscribeError | undefined;
  return {ok: false, error: code && KNOWN.has(code) ? code : 'provider_busy'};
}
