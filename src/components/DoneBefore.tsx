import {CheckCircleIcon} from '@heroicons/react/20/solid';
import {use} from 'react';
import {ProgressContext} from '../state/ProgressContext';
import {useLearner} from '../screens/learnerContext';
import {formatDay, type DayKey} from '../lib/dates';
import type {TaskAttempt} from '../lib/attempts';
import type {CompletedLesson} from '../state/model';

// Screens are also rendered alone (tests, previews): no learner or provider means nothing is shown or saved.

/** The saved record of one practice task for the signed-in learner, or undefined (never done / no learner). */
export function useAttempt(key: string): TaskAttempt | undefined {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const api = use(ProgressContext);
  if (!ctx || !api) return undefined;
  return api.get(ctx.learner.id, ctx.track.id).attempts?.[key];
}

/** Every saved attempt record of the signed-in learner (for picker lists). */
export function useAttempts(): Record<string, TaskAttempt> {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const api = use(ProgressContext);
  if (!ctx || !api) return {};
  return api.get(ctx.learner.id, ctx.track.id).attempts ?? {};
}

/** Saves one finished check of a task, dated with the learner's day. */
export function useRecordAttempt(): (key: string, result: {score: number; total: number}) => void {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const api = use(ProgressContext);
  return (key, result) => {
    if (ctx && api) api.recordAttempt(ctx.learner.id, key, result, ctx.today);
  };
}

const when = (day: DayKey, today: DayKey | undefined) => (day === today ? 'bugun' : formatDay(day));

export function scoreText(a: TaskAttempt, unit?: string): string {
  if (a.total > 0) return `${a.best}/${a.total}`;
  if (!unit) return '';
  return unit === '%' ? `${a.best}%` : `${a.best} ${unit}`;
}

/**
 * "Oldin bajarilgan" line shown at the top of a task: when, how many times, best result. Nothing
 * when the task was never done.
 */
export function DoneBefore({attempt, unit}: {attempt: TaskAttempt | undefined; unit?: string}) {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  if (!attempt) return null;
  const score = scoreText(attempt, unit);
  return (
    <p className="done-before" role="status" lang="uz">
      <CheckCircleIcon aria-hidden="true" width={18} height={18} />
      <span>
        <strong>Oldin {attempt.times} marta bajarilgan</strong> · oxirgi marta {when(attempt.last, ctx?.today)}
        {score ? ` · eng yaxshi natija: ${score}` : ''}
      </span>
    </p>
  );
}

/** A finished lesson's record in the same shape (best accuracy as a percentage, unit '%'). */
export function lessonAttempt(c: CompletedLesson | undefined): TaskAttempt | undefined {
  if (!c) return undefined;
  return {first: c.firstCompleted, last: c.lastCompleted, times: Math.max(1, c.times), best: Math.round(c.bestAccuracy * 100), total: 0};
}

/** A small check for picker buttons (a check and "2×" next to "Passage 1"). */
export function DoneMark({attempt, unit}: {attempt: TaskAttempt | undefined; unit?: string}) {
  if (!attempt) return null;
  const score = scoreText(attempt, unit);
  return (
    <span className="done-mark" title={`${attempt.times} marta bajarilgan${score ? ` · eng yaxshi: ${score}` : ''}`}>
      <CheckCircleIcon role="img" aria-label={`${attempt.times} marta bajarilgan`} width={16} height={16} />
      <span className="done-mark-score tabular">{attempt.times}×{score ? ` · ${score}` : ''}</span>
    </span>
  );
}
