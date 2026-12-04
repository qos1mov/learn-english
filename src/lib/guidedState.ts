/**
 * Versioned Guided Day state (ROADMAP 7.3, Phase 5).
 * Version 2 adds timezone, planVersion, the step list, currentStep for exact resume and
 * idempotency keys `${day}:${stepId}`. Version 1 records under the same key are migrated on read.
 */
import {GUIDED_STEP_ORDER, guidedDayStorageKey, type GuidedDayState, type GuidedStepKind} from './guidedDay';
import type {DayKey} from './dates';
import {readJSON, writeJSON} from '../state/storage';
import {readProgress, updateProgress} from '../state/progressBridge';

export const GUIDED_PLAN_VERSION = 2;

export interface GuidedDayStateV2 {
  version: 2;
  learnerId: string;
  /** Learner-local calendar day. */
  day: DayKey;
  timezone: string;
  planVersion: number;
  steps: GuidedStepKind[];
  /** Index of the first step not done yet; steps.length when the day is complete. */
  currentStep: number;
  /** One key `${day}:${stepId}` per completed step. */
  doneSteps: string[];
  updatedAt: string;
}

interface GuidedDayStateV1 {
  version: 1;
  learnerId: string;
  day: string;
  done: Record<string, boolean>;
  updatedAt: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isKind = (v: unknown): v is GuidedStepKind => (GUIDED_STEP_ORDER as readonly unknown[]).includes(v);

function isV1(v: unknown): v is GuidedDayStateV1 {
  return isObj(v) && v.version === 1 && typeof v.learnerId === 'string' && typeof v.day === 'string' && isObj(v.done) && typeof v.updatedAt === 'string';
}

function isV2(v: unknown): v is GuidedDayStateV2 {
  return (
    isObj(v) &&
    v.version === 2 &&
    typeof v.learnerId === 'string' &&
    typeof v.day === 'string' &&
    typeof v.timezone === 'string' &&
    typeof v.planVersion === 'number' &&
    Array.isArray(v.steps) &&
    v.steps.every(isKind) &&
    Array.isArray(v.doneSteps) &&
    v.doneSteps.every(s => typeof s === 'string') &&
    typeof v.currentStep === 'number' &&
    typeof v.updatedAt === 'string'
  );
}

export const stepKey = (day: DayKey, step: GuidedStepKind): string => `${day}:${step}`;

export function localTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Recomputes currentStep from doneSteps and drops duplicate keys or keys of another day. */
function normalize(s: GuidedDayStateV2): GuidedDayStateV2 {
  // A record saved under an older plan takes the current step list, so new steps are required too.
  const steps = [...GUIDED_STEP_ORDER];
  const valid = new Set(steps.map(k => stepKey(s.day, k)));
  const doneSteps = [...new Set(s.doneSteps)].filter(k => valid.has(k));
  const done = new Set(doneSteps);
  const idx = steps.findIndex(k => !done.has(stepKey(s.day, k)));
  return {...s, planVersion: GUIDED_PLAN_VERSION, steps, doneSteps, currentStep: idx === -1 ? steps.length : idx};
}

export function emptyGuidedState(learnerId: string, day: DayKey, timezone = localTimezone()): GuidedDayStateV2 {
  return {
    version: 2,
    learnerId,
    day,
    timezone,
    planVersion: GUIDED_PLAN_VERSION,
    steps: [...GUIDED_STEP_ORDER],
    currentStep: 0,
    doneSteps: [],
    updatedAt: '',
  };
}

/** Reads any stored shape for this learner and day; null when it is foreign, corrupt or another day. */
export function migrateGuidedDay(raw: unknown, learnerId: string, day: DayKey, timezone = localTimezone()): GuidedDayStateV2 | null {
  if (isV2(raw)) {
    if (raw.learnerId !== learnerId || raw.day !== day) return null;
    return normalize(raw);
  }
  if (isV1(raw)) {
    if (raw.learnerId !== learnerId || raw.day !== day) return null;
    const base = emptyGuidedState(learnerId, day, timezone);
    const doneSteps = GUIDED_STEP_ORDER.filter(k => raw.done[k] === true).map(k => stepKey(day, k));
    return normalize({...base, doneSteps, updatedAt: raw.updatedAt});
  }
  return null;
}

const anyValue = (_v: unknown): _v is unknown => true;

function localGuided(learnerId: string, day: DayKey): GuidedDayStateV2 | null {
  return migrateGuidedDay(readJSON<unknown>(guidedDayStorageKey(learnerId, day), null, anyValue), learnerId, day);
}

/** This phone's copy and the synced one (steps done on another phone) together. */
export function loadGuidedState(learnerId: string, day: DayKey): GuidedDayStateV2 {
  const local = localGuided(learnerId, day);
  const synced = migrateGuidedDay(readProgress(learnerId).guided?.[day], learnerId, day);
  if (local && synced) return mergeGuidedStates(local, synced);
  return local ?? synced ?? emptyGuidedState(learnerId, day);
}

function saveSynced(learnerId: string, day: DayKey, s: GuidedDayStateV2): void {
  updateProgress(learnerId, p => {
    const prev = migrateGuidedDay(p.guided?.[day], learnerId, day);
    return {...p, guided: {...(p.guided ?? {}), [day]: prev ? mergeGuidedStates(s, prev) : s}};
  });
}

/** Copies Guided Days saved on this phone only into the synced progress (the recent ones, once). */
export function migrateGuidedDays(learnerId: string, days: DayKey[]): void {
  for (const day of days) {
    const local = localGuided(learnerId, day);
    if (!local || local.doneSteps.length === 0) continue;
    const synced = migrateGuidedDay(readProgress(learnerId).guided?.[day], learnerId, day);
    if (!synced || local.doneSteps.some(k => !synced.doneSteps.includes(k))) saveSynced(learnerId, day, local);
  }
}

/** Marks a step done once. A repeated call (double tap, second tab) changes and writes nothing. */
export function completeGuidedStep(
  learnerId: string,
  day: DayKey,
  step: GuidedStepKind,
  now: string = new Date().toISOString(),
): {state: GuidedDayStateV2; changed: boolean} {
  const current = loadGuidedState(learnerId, day);
  const key = stepKey(day, step);
  if (current.doneSteps.includes(key)) return {state: current, changed: false};
  const next = normalize({...current, doneSteps: [...current.doneSteps, key], updatedAt: now});
  writeJSON(guidedDayStorageKey(learnerId, day), next);
  saveSynced(learnerId, day, next);
  return {state: next, changed: true};
}

/** Union of two copies for the same learner and day (another tab or the cloud); never loses a done step. */
export function mergeGuidedStates(a: GuidedDayStateV2, b: GuidedDayStateV2): GuidedDayStateV2 {
  if (a.learnerId !== b.learnerId || a.day !== b.day) return a;
  // Order-independent, so two phones merging each other's copy end up with the same record.
  const base = a.updatedAt !== b.updatedAt ? (a.updatedAt > b.updatedAt ? a : b) : a.timezone <= b.timezone ? a : b;
  const done = new Set([...a.doneSteps, ...b.doneSteps]);
  return normalize({
    ...base,
    doneSteps: GUIDED_STEP_ORDER.map(k => stepKey(a.day, k)).filter(k => done.has(k)),
    updatedAt: base.updatedAt,
  });
}

export function isDayComplete(s: GuidedDayStateV2): boolean {
  return s.currentStep >= s.steps.length;
}

/** Calls onChange when another tab writes this learner's Guided Day for `day`. Returns an unsubscribe. */
export function subscribeGuidedDay(learnerId: string, day: DayKey, onChange: (s: GuidedDayStateV2) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const key = guidedDayStorageKey(learnerId, day);
  const handler = (e: StorageEvent) => {
    if (e.key !== key || e.newValue === null) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(e.newValue);
    } catch {
      return;
    }
    const incoming = migrateGuidedDay(parsed, learnerId, day);
    if (!incoming) return;
    onChange(mergeGuidedStates(loadGuidedState(learnerId, day), incoming));
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

/** The done-map view used by guidedDayProgress, derived from the v2 state (read-only). */
export function toLegacyView(s: GuidedDayStateV2): GuidedDayState {
  const done = new Set(s.doneSteps);
  const map = {review: false, grammar: false, listening: false, speaking: false, reading: false, production: false} as Record<GuidedStepKind, boolean>;
  for (const k of GUIDED_STEP_ORDER) map[k] = done.has(stepKey(s.day, k));
  return {version: 1, learnerId: s.learnerId, day: s.day, done: map, updatedAt: s.updatedAt};
}
