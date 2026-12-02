/**
 * IELTS Writing practice: pure helpers (no React, no network).
 * Drafts and submissions live in the learner's progress doc under `writing`,
 * so they sync through the existing versioned save (le_save_progress).
 */

export type WritingKind = 'task1' | 'task2';

export interface WritingIssue {
  quote: string;
  problem: string;
  fix: string;
  band9Rewrite?: string;
}

export interface CriterionFeedback {
  band: number;
  summary: string;
  summaryUz?: string;
  issues: WritingIssue[];
}

/** The shape returned by /api/ai/writing-feedback (validated on the server and again here). */
export interface WritingFeedback {
  criteria: {taskResponse: CriterionFeedback; coherence: CriterionFeedback; lexical: CriterionFeedback; grammar: CriterionFeedback};
  overall: number;
  nextSteps: string[];
  model: string;
  estimate: true;
}

export interface WritingDraft {
  taskId: string;
  kind: WritingKind;
  text: string;
  /** Seconds spent with the timer running. */
  elapsedSec: number;
  /** Set when this draft is a revision of a submission. */
  revisionOf?: string;
  updatedAt: string;
}

export interface WritingSubmission {
  id: string;
  taskId: string;
  kind: WritingKind;
  text: string;
  words: number;
  elapsedSec: number;
  revisionOf?: string;
  submittedAt: string;
  feedback: WritingFeedback;
}

export interface WritingState {
  drafts: Record<string, WritingDraft>;
  submissions: WritingSubmission[];
}

/** Kept small so the progress doc stays well under the server's size cap. */
export const SUBMISSION_LIMIT = 5;
export const DRAFT_MAX_CHARS = 12_000;
/** The server rejects essays outside 50–1200 words. */
export const MIN_SUBMIT_WORDS = 50;
export const MAX_SUBMIT_WORDS = 1200;
export const TARGET_WORDS: Record<WritingKind, number> = {task1: 150, task2: 250};
export const TIME_LIMIT_SEC: Record<WritingKind, number> = {task1: 20 * 60, task2: 40 * 60};

export function emptyWriting(): WritingState {
  return {drafts: {}, submissions: []};
}

/** Words as IELTS examiners count them: hyphenated and apostrophe forms are one word, numbers count. */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

export function remainingSec(kind: WritingKind, elapsedSec: number): number {
  return Math.max(0, TIME_LIMIT_SEC[kind] - Math.max(0, Math.floor(elapsedSec)));
}

/** 125 -> "02:05" */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function canSubmit(text: string): boolean {
  const n = countWords(text);
  return n >= MIN_SUBMIT_WORDS && n <= MAX_SUBMIT_WORDS;
}

export function applyDraft(w: WritingState, draft: WritingDraft): WritingState {
  const text = draft.text.slice(0, DRAFT_MAX_CHARS);
  return {...w, drafts: {...w.drafts, [draft.taskId]: {...draft, text}}};
}

/** A submission with its feedback: kept (last SUBMISSION_LIMIT), and the task's draft is cleared. */
export function applySubmission(w: WritingState, sub: WritingSubmission): WritingState {
  const rest = w.submissions.filter(s => s.id !== sub.id);
  const drafts = {...w.drafts};
  delete drafts[sub.taskId];
  return {drafts, submissions: sortSubs([...rest, {...sub, text: sub.text.slice(0, DRAFT_MAX_CHARS)}]).slice(-SUBMISSION_LIMIT)};
}

/** The latest submission for a task, if any. */
export function latestFor(w: WritingState, taskId: string): WritingSubmission | undefined {
  return [...w.submissions].reverse().find(s => s.taskId === taskId);
}

/** Per-criterion band change from the submission this one revised (null when it is not a revision). */
export function compareToPrevious(w: WritingState, sub: WritingSubmission): Record<keyof WritingFeedback['criteria'] | 'overall', number> | null {
  const prev = sub.revisionOf ? w.submissions.find(s => s.id === sub.revisionOf) : undefined;
  if (!prev) return null;
  const c = sub.feedback.criteria;
  const p = prev.feedback.criteria;
  return {
    taskResponse: c.taskResponse.band - p.taskResponse.band,
    coherence: c.coherence.band - p.coherence.band,
    lexical: c.lexical.band - p.lexical.band,
    grammar: c.grammar.band - p.grammar.band,
    overall: sub.feedback.overall - prev.feedback.overall,
  };
}

function sortSubs(list: WritingSubmission[]): WritingSubmission[] {
  return list.sort((x, y) => (x.submittedAt === y.submittedAt ? (x.id < y.id ? -1 : 1) : x.submittedAt < y.submittedAt ? -1 : 1));
}

/** Two copies become one: per task the newer draft wins; submissions from both, once, newest kept. Order-independent. */
export function mergeWriting(a: WritingState, b: WritingState): WritingState {
  const drafts: Record<string, WritingDraft> = {};
  for (const id of [...new Set([...Object.keys(a.drafts), ...Object.keys(b.drafts)])].sort()) {
    const x = a.drafts[id];
    const y = b.drafts[id];
    drafts[id] = !x ? y : !y ? x : x.updatedAt === y.updatedAt ? (x.text >= y.text ? x : y) : x.updatedAt > y.updatedAt ? x : y;
  }
  const byId = new Map<string, WritingSubmission>();
  for (const s of [...a.submissions, ...b.submissions]) if (!byId.has(s.id)) byId.set(s.id, s);
  const submissions = sortSubs([...byId.values()]).slice(-SUBMISSION_LIMIT);
  // A draft older than a submission of the same task was already submitted elsewhere.
  for (const s of submissions) {
    const d = drafts[s.taskId];
    if (d && d.updatedAt <= s.submittedAt) delete drafts[s.taskId];
  }
  return {drafts, submissions};
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isKind = (v: unknown): v is WritingKind => v === 'task1' || v === 'task2';

function isCriterion(v: unknown): v is CriterionFeedback {
  return (
    isObj(v) &&
    typeof v.band === 'number' &&
    v.band >= 0 &&
    v.band <= 9 &&
    Number.isInteger(v.band * 2) &&
    typeof v.summary === 'string' &&
    Array.isArray(v.issues) &&
    v.issues.every(
      i =>
        isObj(i) &&
        typeof i.quote === 'string' &&
        typeof i.problem === 'string' &&
        typeof i.fix === 'string' &&
        (i.band9Rewrite === undefined || typeof i.band9Rewrite === 'string'),
    )
  );
}

export function isWritingFeedback(v: unknown): v is WritingFeedback {
  if (!isObj(v) || !isObj(v.criteria) || v.estimate !== true || typeof v.model !== 'string') return false;
  const c = v.criteria;
  return (
    isCriterion(c.taskResponse) &&
    isCriterion(c.coherence) &&
    isCriterion(c.lexical) &&
    isCriterion(c.grammar) &&
    typeof v.overall === 'number' &&
    v.overall >= 0 &&
    v.overall <= 9 &&
    Array.isArray(v.nextSteps) &&
    v.nextSteps.every(s => typeof s === 'string')
  );
}

function isDraft(v: unknown): v is WritingDraft {
  return isObj(v) && typeof v.taskId === 'string' && isKind(v.kind) && typeof v.text === 'string' && typeof v.elapsedSec === 'number' && typeof v.updatedAt === 'string';
}

function isSubmission(v: unknown): v is WritingSubmission {
  return (
    isObj(v) &&
    typeof v.id === 'string' &&
    typeof v.taskId === 'string' &&
    isKind(v.kind) &&
    typeof v.text === 'string' &&
    typeof v.words === 'number' &&
    typeof v.submittedAt === 'string' &&
    isWritingFeedback(v.feedback)
  );
}

/** Tolerant read of a stored `writing` field: drops anything malformed instead of failing the whole doc. */
export function normalizeWriting(v: unknown): WritingState {
  if (!isObj(v)) return emptyWriting();
  const drafts: Record<string, WritingDraft> = {};
  if (isObj(v.drafts)) for (const [k, d] of Object.entries(v.drafts)) if (isDraft(d) && d.taskId === k) drafts[k] = {...d, elapsedSec: typeof d.elapsedSec === 'number' && Number.isFinite(d.elapsedSec) ? Math.max(0, d.elapsedSec) : 0};
  const submissions = Array.isArray(v.submissions) ? sortSubs(v.submissions.filter(isSubmission)).slice(-SUBMISSION_LIMIT) : [];
  return {drafts, submissions};
}
