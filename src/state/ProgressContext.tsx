import {createContext, use, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode} from 'react';
import type {HintLang, TrackId} from '../content/types';
import type {DayKey} from '../lib/dates';
import {getBackend} from '../server/index';
import type {Backend} from '../server/backend';
import {getLearnerSession} from './session';
import {KEYS, storageOk, writeJSON} from './storage';
import {
  applyActivityTick,
  applyAttempt,
  applyAnswerMetrics,
  applyFlashcard,
  applySentence,
  applySession,
  type LabSentence,
  type LearnerProgress,
  type SessionInput,
} from './model';
import {SyncEngine, type SyncStatus} from './sync';
import {loadLearner, setProgressBridge} from './progressBridge';
import {applyDraft, applySubmission, emptyWriting, type WritingDraft, type WritingState, type WritingSubmission} from '../lib/writing';

export interface ProgressApi {
  /** Progress per learner id (the local copies; the logged-in learner's is kept in sync with the server). */
  all: Record<string, LearnerProgress>;
  get: (learnerId: string, trackId?: TrackId) => LearnerProgress;
  ensureLearner: (learnerId: string, trackId: TrackId) => LearnerProgress;
  completeSession: (learnerId: string, input: SessionInput, today: DayKey) => LearnerProgress;
  gradeFlashcard: (learnerId: string, itemId: string, correct: boolean, today: DayKey) => void;
  setHint: (learnerId: string, hint: HintLang) => void;
  /** A sentence made in the Tenses lab. */
  addSentence: (learnerId: string, sentence: LabSentence) => void;
  /** The IELTS Writing draft for one task (saved locally, synced like the rest of the progress). */
  saveWritingDraft: (learnerId: string, draft: WritingDraft) => void;
  /** A submitted essay with its feedback (the last few are kept). */
  addWritingSubmission: (learnerId: string, submission: WritingSubmission) => void;
  /** Records open/active seconds and tab-leave count for the day. */
  recordActivityTick: (learnerId: string, day: DayKey, delta: {openDelta: number; activeDelta: number; leftDelta: number}) => void;
  /** Records answer count, correct count, and too-fast answers for the day. */
  recordAnswerMetrics: (learnerId: string, day: DayKey, metrics: {total: number; correct: number; tooFast?: number}) => void;
  /** A practice task (IELTS section, level exam card) was finished: kept so it shows as done before. */
  recordAttempt: (learnerId: string, key: string, result: {score: number; total: number}, today: DayKey) => void;
  /** Applies a pure transform to the learner's writing state (offline checks, mistakes, versions). */
  updateWriting: (learnerId: string, fn: (w: WritingState) => WritingState) => void;
  /** After login: fetch the server copy and merge it into this phone's. */
  pullFromServer: (learnerId: string) => Promise<void>;
  /** Push any unsent changes now (before logging out). */
  flush: () => Promise<void>;
  sync: SyncEngine;
  /** False once the browser refused to save locally (private mode, full storage). */
  canSave: boolean;
}

export const ProgressContext = createContext<ProgressApi | null>(null);

export {loadLearner};

function loadInitial(): Record<string, LearnerProgress> {
  const s = getLearnerSession();
  if (!s) return {};
  return {[s.userId]: loadLearner(s.userId, s.trackId)};
}

export function ProgressProvider({children, backend}: {children: ReactNode; backend?: () => Promise<Backend>}) {
  const [all, setAll] = useState<Record<string, LearnerProgress>>(loadInitial);
  const [canSave, setCanSave] = useState(true);
  // The latest value, so two actions in one event both build on each other.
  const latest = useRef(all);

  /** Save the local copy (the offline cache). */
  const store = useCallback((next: LearnerProgress) => {
    latest.current = {...latest.current, [next.learnerId]: next};
    writeJSON(KEYS.learner(next.learnerId), next);
    setCanSave(storageOk());
    setAll(latest.current);
  }, []);

  const ensureLearner = useCallback(
    (learnerId: string, trackId: TrackId): LearnerProgress => {
      const existing = latest.current[learnerId];
      if (existing) {
        if (existing.trackId !== trackId) {
          const updated = {...existing, trackId};
          store(updated);
          return updated;
        }
        return existing;
      }
      const loaded = loadLearner(learnerId, trackId);
      store(loaded);
      return loaded;
    },
    [store],
  );

  const [engine] = useState(
    () =>
      new SyncEngine({
        backend: backend ?? getBackend,
        read: id => {
          if (latest.current[id]) return latest.current[id];
          const s = getLearnerSession();
          return loadLearner(id, s?.userId === id ? s.trackId : 'g1');
        },
        // Writes coming from a merge: store them, but they don't need pushing again by themselves.
        write: next => store(next),
      }),
  );

  useEffect(() => engine.attach(), [engine]);

  /** A change made on this phone: save it, then push it to the server soon. */
  const commit = useCallback(
    (next: LearnerProgress) => {
      store(next);
      engine.markDirty(next.learnerId);
    },
    [store, engine],
  );

  const get = useCallback(
    (id: string, trackId: TrackId = 'g1') => latest.current[id] ?? all[id] ?? loadLearner(id, trackId),
    [all],
  );
  const now = () => new Date().toISOString();

  // Plain modules (onboarding, placement, Guided Day, evidence, settings) save into this progress
  // through the bridge. Set during render, not in an effect: children's effects run before this
  // component's, and a write that skipped the provider would be overwritten by its stale copy.
  const bridgeGet = useCallback((id: string) => latest.current[id] ?? loadLearner(id, 'g1'), []);
  setProgressBridge({get: bridgeGet, commit});
  useEffect(() => setProgressBridge({get: bridgeGet, commit}), [bridgeGet, commit]);

  const completeSession = useCallback(
    (learnerId: string, input: SessionInput, today: DayKey) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      const next = applySession(base, input, today, now());
      commit(next);
      return next;
    },
    [commit],
  );

  const gradeFlashcard = useCallback(
    (learnerId: string, itemId: string, correct: boolean, today: DayKey) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit(applyFlashcard(base, itemId, correct, today, now()));
    },
    [commit],
  );

  const setHint = useCallback(
    (learnerId: string, hint: HintLang) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit({...base, settings: {...base.settings, hint}, updatedAt: now()});
    },
    [commit],
  );

  const addSentence = useCallback(
    (learnerId: string, sentence: LabSentence) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit(applySentence(base, sentence, now()));
    },
    [commit],
  );

  const saveWritingDraft = useCallback(
    (learnerId: string, draft: WritingDraft) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit({...base, writing: applyDraft(base.writing ?? emptyWriting(), draft), updatedAt: now()});
    },
    [commit],
  );

  const addWritingSubmission = useCallback(
    (learnerId: string, submission: WritingSubmission) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit({...base, writing: applySubmission(base.writing ?? emptyWriting(), submission), updatedAt: now()});
    },
    [commit],
  );

  const recordActivityTick = useCallback(
    (learnerId: string, day: DayKey, delta: {openDelta: number; activeDelta: number; leftDelta: number}) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit(applyActivityTick(base, day, delta, now()));
    },
    [commit],
  );

  const recordAnswerMetrics = useCallback(
    (learnerId: string, day: DayKey, metrics: {total: number; correct: number; tooFast?: number}) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit(applyAnswerMetrics(base, day, metrics, now()));
    },
    [commit],
  );

  const recordAttempt = useCallback(
    (learnerId: string, key: string, result: {score: number; total: number}, today: DayKey) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit(applyAttempt(base, key, result, today, now()));
    },
    [commit],
  );

  const updateWriting = useCallback(
    (learnerId: string, fn: (w: WritingState) => WritingState) => {
      const base = latest.current[learnerId] ?? loadLearner(learnerId, 'g1');
      commit({...base, writing: fn(base.writing ?? emptyWriting()), updatedAt: now()});
    },
    [commit],
  );

  const pullFromServer = useCallback((learnerId: string) => engine.pull(learnerId), [engine]);
  const flush = useCallback(() => engine.flush(), [engine]);

  const api = useMemo<ProgressApi>(
    () => ({all, get, ensureLearner, completeSession, gradeFlashcard, setHint, addSentence, saveWritingDraft, addWritingSubmission, recordActivityTick, recordAnswerMetrics, recordAttempt, updateWriting, pullFromServer, flush, sync: engine, canSave}),
    [all, get, ensureLearner, completeSession, gradeFlashcard, setHint, addSentence, saveWritingDraft, addWritingSubmission, recordActivityTick, recordAnswerMetrics, recordAttempt, updateWriting, pullFromServer, flush, engine, canSave],
  );
  return <ProgressContext value={api}>{children}</ProgressContext>;
}

export function useProgress(): ProgressApi {
  const api = use(ProgressContext);
  if (!api) throw new Error('useProgress needs <ProgressProvider>');
  return api;
}

/** 'synced' | 'saving' | 'offline' | 'error' | 'idle' for the logged-in learner. */
export function useSyncStatus(): SyncStatus {
  const {sync} = useProgress();
  return useSyncExternalStore(sync.subscribe, sync.getStatus, sync.getStatus);
}
