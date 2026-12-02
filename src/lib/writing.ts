/**
 * IELTS Writing practice: pure helpers (no React, no network).
 * Drafts and submissions live in the learner's progress doc under `writing`,
 * so they sync through the existing versioned save (le_save_progress).
 */

export type WritingKind = 'task1' | 'task2';
export type WritingStage = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const WRITING_STAGES: readonly WritingStage[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export interface WritingTaskProgress {
  passed: boolean;
  passedAt?: string;
  bestWords?: number;
  attempts: number;
}

export interface WritingMistakeStat {
  code: string;
  labelUz: string;
  count: number;
  lastSeen: string;
  example?: string;
}

export interface WritingVersion {
  id: string;
  taskId: string;
  text: string;
  words: number;
  savedAt: string;
  source: 'offline' | 'ai' | 'manual';
  passed?: boolean;
  overall?: number;
}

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
  /** Per-task completion & attempt count (absent in older saves). */
  completedTasks?: Record<string, WritingTaskProgress>;
  /** Recurring mistake counts keyed by mistake code (absent in older saves). */
  mistakes?: Record<string, WritingMistakeStat>;
  /** Saved text snapshots for side-by-side comparison (newest kept). */
  versions?: WritingVersion[];
}

/** Kept small so the progress doc stays well under the server's size cap. */
export const SUBMISSION_LIMIT = 5;
export const VERSION_LIMIT = 12;
export const MISTAKE_LIMIT = 12;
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
  return {
    ...w,
    drafts,
    submissions: sortSubs([...rest, {...sub, text: sub.text.slice(0, DRAFT_MAX_CHARS)}]).slice(-SUBMISSION_LIMIT),
  };
}

/** Records a task attempt/pass in completedTasks. */
export function applyTaskOutcome(
  w: WritingState,
  taskId: string,
  passed: boolean,
  words: number,
  now: string,
): WritingState {
  const prev = w.completedTasks?.[taskId];
  const next: WritingTaskProgress = {
    passed: (prev?.passed ?? false) || passed,
    ...(prev?.passedAt || passed ? {passedAt: prev?.passedAt ?? now} : {}),
    bestWords: Math.max(prev?.bestWords ?? 0, words),
    attempts: (prev?.attempts ?? 0) + 1,
  };
  return {...w, completedTasks: {...(w.completedTasks ?? {}), [taskId]: next}};
}

/** Records recurring mistakes (keeping at most MISTAKE_LIMIT most recent/frequent). */
export function recordWritingMistakes(
  w: WritingState,
  items: {code: string; labelUz: string; example?: string}[],
  now: string,
): WritingState {
  if (items.length === 0) return w;
  const next: Record<string, WritingMistakeStat> = {...(w.mistakes ?? {})};
  for (const item of items) {
    const prev = next[item.code];
    next[item.code] = {
      code: item.code,
      labelUz: item.labelUz,
      count: (prev?.count ?? 0) + 1,
      lastSeen: now,
      ...(item.example ? {example: item.example.slice(0, 120)} : prev?.example ? {example: prev.example} : {}),
    };
  }
  const trimmed = Object.values(next)
    .sort((a, b) => b.count - a.count || (a.lastSeen < b.lastSeen ? 1 : -1))
    .slice(0, MISTAKE_LIMIT);
  const out: Record<string, WritingMistakeStat> = {};
  for (const m of trimmed) out[m.code] = m;
  return {...w, mistakes: out};
}

/** Saves a version snapshot for side-by-side comparison. */
export function addWritingVersion(w: WritingState, version: WritingVersion): WritingState {
  const prev = w.versions ?? [];
  const rest = prev.filter(v => v.id !== version.id);
  const sorted = sortVersions([...rest, {...version, text: version.text.slice(0, DRAFT_MAX_CHARS)}]).slice(-VERSION_LIMIT);
  return {...w, versions: sorted};
}

export function versionsFor(w: WritingState, taskId: string): WritingVersion[] {
  return (w.versions ?? []).filter(v => v.taskId === taskId);
}

export function topMistakes(w: WritingState, limit = 3): WritingMistakeStat[] {
  return Object.values(w.mistakes ?? {})
    .sort((a, b) => b.count - a.count || (a.lastSeen < b.lastSeen ? 1 : -1))
    .slice(0, limit);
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

function sortVersions(list: WritingVersion[]): WritingVersion[] {
  return list.sort((x, y) => (x.savedAt === y.savedAt ? (x.id < y.id ? -1 : 1) : x.savedAt < y.savedAt ? -1 : 1));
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

  let completedTasks: Record<string, WritingTaskProgress> | undefined;
  if (a.completedTasks || b.completedTasks) {
    completedTasks = {};
    const ac = a.completedTasks ?? {};
    const bc = b.completedTasks ?? {};
    for (const id of [...new Set([...Object.keys(ac), ...Object.keys(bc)])].sort()) {
      const x = ac[id];
      const y = bc[id];
      if (!x) completedTasks[id] = y;
      else if (!y) completedTasks[id] = x;
      else {
        const passed = x.passed || y.passed;
        const passedAt = x.passedAt && y.passedAt ? (x.passedAt < y.passedAt ? x.passedAt : y.passedAt) : x.passedAt ?? y.passedAt;
        completedTasks[id] = {
          passed,
          ...(passedAt ? {passedAt} : {}),
          bestWords: Math.max(x.bestWords ?? 0, y.bestWords ?? 0),
          attempts: Math.max(x.attempts, y.attempts),
        };
      }
    }
  }

  let mistakes: Record<string, WritingMistakeStat> | undefined;
  if (a.mistakes || b.mistakes) {
    mistakes = {};
    const am = a.mistakes ?? {};
    const bm = b.mistakes ?? {};
    for (const code of [...new Set([...Object.keys(am), ...Object.keys(bm)])].sort()) {
      const x = am[code];
      const y = bm[code];
      if (!x) mistakes[code] = y;
      else if (!y) mistakes[code] = x;
      else {
        const newer = x.lastSeen >= y.lastSeen ? x : y;
        mistakes[code] = {
          code,
          labelUz: newer.labelUz,
          count: Math.max(x.count, y.count),
          lastSeen: newer.lastSeen,
          ...(newer.example ? {example: newer.example} : {}),
        };
      }
    }
  }

  let versions: WritingVersion[] | undefined;
  if (a.versions || b.versions) {
    const byVer = new Map<string, WritingVersion>();
    for (const v of [...(a.versions ?? []), ...(b.versions ?? [])]) if (!byVer.has(v.id)) byVer.set(v.id, v);
    versions = sortVersions([...byVer.values()]).slice(-VERSION_LIMIT);
  }

  return {
    drafts,
    submissions,
    ...(completedTasks ? {completedTasks} : {}),
    ...(mistakes ? {mistakes} : {}),
    ...(versions ? {versions} : {}),
  };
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

function isTaskProgress(v: unknown): v is WritingTaskProgress {
  return isObj(v) && typeof v.passed === 'boolean' && typeof v.attempts === 'number' && Number.isFinite(v.attempts);
}

function isMistakeStat(v: unknown): v is WritingMistakeStat {
  return isObj(v) && typeof v.code === 'string' && typeof v.labelUz === 'string' && typeof v.count === 'number' && typeof v.lastSeen === 'string';
}

function isVersion(v: unknown): v is WritingVersion {
  return (
    isObj(v) &&
    typeof v.id === 'string' &&
    typeof v.taskId === 'string' &&
    typeof v.text === 'string' &&
    typeof v.words === 'number' &&
    typeof v.savedAt === 'string' &&
    (v.source === 'offline' || v.source === 'ai' || v.source === 'manual')
  );
}

/** Tolerant read of a stored `writing` field: drops anything malformed instead of failing the whole doc. */
export function normalizeWriting(v: unknown): WritingState {
  if (!isObj(v)) return emptyWriting();
  const drafts: Record<string, WritingDraft> = {};
  if (isObj(v.drafts)) for (const [k, d] of Object.entries(v.drafts)) if (isDraft(d) && d.taskId === k) drafts[k] = {...d, elapsedSec: typeof d.elapsedSec === 'number' && Number.isFinite(d.elapsedSec) ? Math.max(0, d.elapsedSec) : 0};
  const submissions = Array.isArray(v.submissions) ? sortSubs(v.submissions.filter(isSubmission)).slice(-SUBMISSION_LIMIT) : [];

  let completedTasks: Record<string, WritingTaskProgress> | undefined;
  if (isObj(v.completedTasks)) {
    const valid: Record<string, WritingTaskProgress> = {};
    for (const [k, p] of Object.entries(v.completedTasks)) if (isTaskProgress(p)) valid[k] = p;
    if (Object.keys(valid).length > 0) completedTasks = valid;
  }

  let mistakes: Record<string, WritingMistakeStat> | undefined;
  if (isObj(v.mistakes)) {
    const valid: Record<string, WritingMistakeStat> = {};
    for (const [k, m] of Object.entries(v.mistakes)) if (isMistakeStat(m) && m.code === k) valid[k] = m;
    if (Object.keys(valid).length > 0) mistakes = valid;
  }

  let versions: WritingVersion[] | undefined;
  if (Array.isArray(v.versions)) {
    const valid = sortVersions(v.versions.filter(isVersion)).slice(-VERSION_LIMIT);
    if (valid.length > 0) versions = valid;
  }

  return {
    drafts,
    submissions,
    ...(completedTasks ? {completedTasks} : {}),
    ...(mistakes ? {mistakes} : {}),
    ...(versions ? {versions} : {}),
  };
}
