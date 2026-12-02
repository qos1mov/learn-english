import {
  CRITERIA,
  SPEAKING_CRITERIA,
  type CriterionFeedback,
  type FeedbackIssue,
  type SpeakingCriterionFeedback,
  type SpeakingFeedback,
  type SpeakingInput,
  type WritingFeedback,
  type WritingInput,
  type WritingStage,
} from './types.js';

export const PROMPT_MAX_CHARS = 2000;
export const ESSAY_MIN_WORDS = 50;
export const ESSAY_MAX_WORDS = 1200;
export const ESSAY_MAX_CHARS = 12000;

const STAGE_MIN_WORDS: Record<WritingStage, number> = {
  A1: 4,
  A2: 15,
  B1: 40,
  B2: 50,
  C1: 50,
  C2: 50,
};

function isStage(v: unknown): v is WritingStage {
  return v === 'A1' || v === 'A2' || v === 'B1' || v === 'B2' || v === 'C1' || v === 'C2';
}

export const SPEAKING_MIN_WORDS = 15;
export const SPEAKING_MAX_WORDS = 800;
export const SPEAKING_MAX_CHARS = 8000;

/** Same rule as the client (src/lib/writing.ts): runs of letters/digits, with inner apostrophes and hyphens. */
export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export type InputCheck = {ok: true; value: WritingInput} | {ok: false; error: string};

/** Validates the browser's request body. Unknown fields are ignored; no user id is ever read from it. */
export function parseWritingInput(body: unknown): InputCheck {
  if (!isObj(body)) return {ok: false, error: 'body_not_object'};
  const {task, stage, prompt, essay} = body;
  if (task !== 'task1' && task !== 'task2') return {ok: false, error: 'invalid_task'};
  if (stage !== undefined && !isStage(stage)) return {ok: false, error: 'invalid_stage'};
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > PROMPT_MAX_CHARS) return {ok: false, error: 'invalid_prompt'};
  if (typeof essay !== 'string' || essay.length > ESSAY_MAX_CHARS) return {ok: false, error: 'invalid_essay'};
  const words = countWords(essay);
  const minWords = stage ? STAGE_MIN_WORDS[stage] : ESSAY_MIN_WORDS;
  if (words < minWords) return {ok: false, error: 'essay_too_short'};
  if (words > ESSAY_MAX_WORDS) return {ok: false, error: 'essay_too_long'};
  return {ok: true, value: {task, ...(stage ? {stage} : {}), prompt: prompt.trim(), essay: essay.trim()}};
}

const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function isBand(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 9 && Math.round(v * 2) === v * 2;
}

function parseIssue(v: unknown): FeedbackIssue | null {
  if (!isObj(v)) return null;
  if (!str(v.quote, 400) || !str(v.problem, 600) || !str(v.fix, 600)) return null;
  let band9Rewrite: string | undefined;
  if (v.band9Rewrite !== undefined && v.band9Rewrite !== null) {
    if (typeof v.band9Rewrite !== 'string' || v.band9Rewrite.length > 800) return null;
    const trimmed = v.band9Rewrite.trim();
    if (trimmed.length > 0) band9Rewrite = trimmed;
  }
  return band9Rewrite ? {quote: v.quote.trim(), problem: v.problem.trim(), fix: v.fix.trim(), band9Rewrite} : {quote: v.quote.trim(), problem: v.problem.trim(), fix: v.fix.trim()};
}

function parseCriterion(v: unknown): CriterionFeedback | null {
  if (!isObj(v)) return null;
  if (!isBand(v.band) || !str(v.summary, 1200) || !str(v.summaryUz, 1200)) return null;
  if (!Array.isArray(v.issues) || v.issues.length > 8) return null;
  const issues: FeedbackIssue[] = [];
  for (const i of v.issues) {
    const p = parseIssue(i);
    if (!p) return null;
    issues.push(p);
  }
  return {band: v.band, summary: v.summary.trim(), summaryUz: v.summaryUz.trim(), issues};
}

/**
 * Strict check of the model's reply. Ollama Cloud models don't support structured outputs,
 * so the reply is free text that must contain exactly the JSON we asked for. Anything else → null.
 * `overall` is recomputed here; the model's own number is ignored.
 */
export function parseModelFeedback(content: unknown, model: string): WritingFeedback | null {
  if (typeof content !== 'string') return null;
  const json = extractJson(content);
  if (json === undefined) return null;
  if (!isObj(json) || !isObj(json.criteria)) return null;
  const criteria = {} as WritingFeedback['criteria'];
  for (const k of CRITERIA) {
    const c = parseCriterion(json.criteria[k]);
    if (!c) return null;
    criteria[k] = c;
  }
  if (!Array.isArray(json.nextSteps) || json.nextSteps.length < 1 || json.nextSteps.length > 6) return null;
  if (!json.nextSteps.every(s => str(s, 400))) return null;
  const mean = CRITERIA.reduce((s, k) => s + criteria[k].band, 0) / CRITERIA.length;
  return {
    criteria,
    overall: Math.round(mean * 2) / 2,
    nextSteps: (json.nextSteps as string[]).map(s => s.trim()),
    model,
    estimate: true,
  };
}

export type SpeakingInputCheck = {ok: true; value: SpeakingInput} | {ok: false; error: string};

export function parseSpeakingInput(body: unknown): SpeakingInputCheck {
  if (!isObj(body)) return {ok: false, error: 'body_not_object'};
  const {part, prompt, transcript, durationSec} = body;
  if (part !== 'part1' && part !== 'part2' && part !== 'part3') return {ok: false, error: 'invalid_part'};
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > PROMPT_MAX_CHARS) return {ok: false, error: 'invalid_prompt'};
  if (typeof transcript !== 'string' || transcript.length > SPEAKING_MAX_CHARS) return {ok: false, error: 'invalid_transcript'};
  const words = countWords(transcript);
  if (words < SPEAKING_MIN_WORDS) return {ok: false, error: 'transcript_too_short'};
  if (words > SPEAKING_MAX_WORDS) return {ok: false, error: 'transcript_too_long'};
  const dur = typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec >= 0 ? Math.min(600, Math.round(durationSec)) : undefined;
  return {ok: true, value: {part, prompt: prompt.trim(), transcript: transcript.trim(), ...(dur !== undefined ? {durationSec: dur} : {})}};
}

function parseSpeakingCriterion(v: unknown): SpeakingCriterionFeedback | null {
  if (!isObj(v)) return null;
  if (!isBand(v.band) || !str(v.summary, 1200) || !str(v.summaryUz, 1200) || !str(v.tip, 800)) return null;
  return {band: v.band, summary: v.summary.trim(), summaryUz: v.summaryUz.trim(), tip: v.tip.trim()};
}

export function parseSpeakingModelFeedback(content: unknown, model: string): SpeakingFeedback | null {
  if (typeof content !== 'string') return null;
  const json = extractJson(content);
  if (json === undefined) return null;
  if (!isObj(json) || !isObj(json.criteria)) return null;
  const criteria = {} as SpeakingFeedback['criteria'];
  for (const k of SPEAKING_CRITERIA) {
    const c = parseSpeakingCriterion(json.criteria[k]);
    if (!c) return null;
    criteria[k] = c;
  }
  if (!str(json.band9SampleAnswer, 2500)) return null;
  if (!Array.isArray(json.nextSteps) || json.nextSteps.length < 1 || json.nextSteps.length > 6) return null;
  if (!json.nextSteps.every(s => str(s, 400))) return null;
  const mean = SPEAKING_CRITERIA.reduce((s, k) => s + criteria[k].band, 0) / SPEAKING_CRITERIA.length;
  return {
    criteria,
    overall: Math.round(mean * 2) / 2,
    band9SampleAnswer: json.band9SampleAnswer.trim(),
    nextSteps: (json.nextSteps as string[]).map(s => s.trim()),
    model,
    estimate: true,
  };
}

/** The JSON object in a reply, tolerating a ```json fence. undefined when there is none or it doesn't parse. */
function extractJson(content: string): unknown {
  let s = content.trim();
  const fence = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) s = fence[1];
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch {
    return undefined;
  }
}
