import {useEffect, useMemo, useState, type CSSProperties} from 'react';
import {Link} from 'react-router';
import {Button} from '@curialy/ui/Button';
import {ProgressBar} from '@curialy/ui/ProgressBar';
import {CheckCircleIcon, ClockIcon} from '@heroicons/react/24/solid';
import {formatDayLong} from '../lib/dates';
import {
  buildGuidedDayPlan,
  guidedDayProgress,
  type GuidedStep,
  type GuidedStepKind,
} from '../lib/guidedDay';
import {completeGuidedStep, loadGuidedState, mergeGuidedStates, subscribeGuidedDay, toLegacyView, type GuidedDayStateV2} from '../lib/guidedState';
import {useProgress} from '../state/ProgressContext';
import {useLearner} from './learnerContext';
import {isEvidenceMet} from '../lib/evidence';

const cardStyle: CSSProperties = {
  background: 'var(--paper)',
  border: '1px solid var(--line)',
  borderRadius: 'var(--radius-card, 24px)',
  padding: 'var(--space-4, 16px)',
  boxShadow: 'var(--ring)',
  display: 'grid',
  gap: 'var(--space-3, 12px)',
};

const stepCardStyle = (isCurrent: boolean, isDone: boolean): CSSProperties => ({
  background: isDone ? 'var(--page)' : 'var(--paper)',
  border: isCurrent ? '2px solid var(--track-g1)' : '1px solid var(--line)',
  borderRadius: 'var(--radius-card, 20px)',
  padding: 'var(--space-4, 16px)',
  boxShadow: isCurrent ? 'var(--ring)' : undefined,
  display: 'grid',
  gap: 'var(--space-3, 12px)',
});

const stepHeadStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 'var(--space-3, 12px)',
};

const badgeNumStyle = (isDone: boolean, isCurrent: boolean): CSSProperties => ({
  width: 34,
  height: 34,
  borderRadius: '50%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 800,
  fontSize: '0.95rem',
  flexShrink: 0,
  background: isDone ? 'var(--ok)' : isCurrent ? 'var(--track-g1)' : 'var(--track-g1-tint)',
  color: isDone || isCurrent ? 'var(--on-accent)' : 'var(--track-g1)',
});

const actionsRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 'var(--space-2, 8px)',
};

const STEP_LABELS: Record<GuidedStepKind, string> = {
  review: 'Takrorlash',
  grammar: 'Grammatika',
  listening: 'Listening',
  speaking: 'Speaking',
  reading: 'Reading',
  production: 'Amaliyot',
};

/**
 * #/learn/:learnerId/guided — 6-step Guided Day stepper persisted per learner & day.
 */
export function GuidedDayScreen() {
  const {learner, track, today} = useLearner();
  const {get} = useProgress();
  const progress = get(learner.id, track.id);
  const base = `/learn/${learner.id}`;

  const plan = useMemo(() => buildGuidedDayPlan(progress, track, today), [progress, track, today]);
  const [dayState, setDayState] = useState<GuidedDayStateV2>(() => loadGuidedState(learner.id, today));

  // Exact resume after reload, and changes from another tab merged in (ROADMAP 7.3).
  useEffect(() => {
    setDayState(loadGuidedState(learner.id, today));
    return subscribeGuidedDay(learner.id, today, setDayState);
  }, [learner.id, today]);

  // Steps done on another phone arrive with the synced progress: merge them in.
  const syncedDay = progress.guided?.[today];
  useEffect(() => {
    if (syncedDay) setDayState(s => mergeGuidedStates(s, loadGuidedState(learner.id, today)));
  }, [syncedDay, learner.id, today]);

  const view = useMemo(() => toLegacyView(dayState), [dayState]);
  const summary = useMemo(() => guidedDayProgress(plan, view), [plan, view]);

  // Idempotent: a double tap or a second tab marks the step once; a done step stays done.
  const handleComplete = (step: GuidedStep) => {
    if (view.done[step.kind]) return;
    setDayState(completeGuidedStep(learner.id, today, step.kind).state);
  };

  return (
    <main className="screen tab-screen" id="main">
      <header className="learner-top">
        <div className="screen-head">
          <div>
            <p className="muted" style={{margin: 0, fontSize: '0.88rem'}}>
              {formatDayLong(today)} · {plan.level.toUpperCase()} darajasi
            </p>
            <h1 className="screen-title" style={{margin: '4px 0 0'}}>
              Kunlik reja (Guided Day)
            </h1>
          </div>
          <Link className="ielts-hub-placement" to={base} viewTransition>
            ← Bosh sahifa
          </Link>
        </div>

        <section style={cardStyle} aria-label="Kunlik reja holati">
          <ProgressBar
            label="Bugungi qadamlar"
            value={summary.completed}
            max={summary.total}
            variant={summary.completed === summary.total ? 'success' : 'accent'}
            hasValueLabel
            formatValueLabel={(v: number, max: number) => `${v} / ${max} qadam`}
          />
          <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, fontSize: '0.92rem'}}>
            <span className="muted">
              {summary.completed === summary.total
                ? `Barakalla! Bugungi ${summary.total} ta qadamning barchasi bajarildi.`
                : `Navbatdagi qadam: ${summary.nextStep?.order}-qadam (${STEP_LABELS[summary.nextStep?.kind ?? 'review']})`}
            </span>
            <span style={{display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600}}>
              <ClockIcon style={{width: 16, height: 16}} aria-hidden="true" />
              Jami ~{plan.totalMinutes} daqiqa
            </span>
          </div>
        </section>
      </header>

      <ol
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'grid',
          gap: 'var(--space-3, 12px)',
        }}
        aria-label="6 bosqichli kunlik reja"
      >
        {plan.steps.map(step => {
          const isDone = view.done[step.kind];
          const isCurrent = summary.nextStep?.kind === step.kind;

          return (
            <li key={step.kind} style={stepCardStyle(isCurrent, isDone)}>
              <div style={stepHeadStyle}>
                <div style={{display: 'flex', gap: 'var(--space-3, 12px)', alignItems: 'flex-start'}}>
                  <span style={badgeNumStyle(isDone, isCurrent)} aria-hidden="true">
                    {isDone ? <CheckCircleIcon style={{width: 22, height: 22}} /> : step.order}
                  </span>
                  <div style={{display: 'grid', gap: 4}}>
                    <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8}}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          color: 'var(--track-g1)',
                        }}
                      >
                        {step.order}-qadam · {STEP_LABELS[step.kind]}
                      </span>
                      <span className="muted" style={{fontSize: '0.8rem'}}>
                        ~{step.minutes} daq
                      </span>
                    </div>
                    <h2 style={{margin: 0, fontSize: '1.05rem', fontWeight: 700}}>{step.titleUz}</h2>
                    <p className="muted" style={{margin: 0, fontSize: '0.9rem'}}>
                      {step.subtitleUz}
                    </p>
                  </div>
                </div>
              </div>

              <div style={actionsRowStyle}>
                <Button
                  label="Boshlash / Davom etish"
                  variant={isDone ? 'secondary' : 'primary'}
                  size="md"
                  href={`${base}${step.route}`}
                />
                <Button
                  label={isDone ? 'Bajarildi' : 'Tugatdim'}
                  variant={isDone ? 'secondary' : 'ghost'}
                  size="md"
                  onClick={() => handleComplete(step)}
                  isDisabled={(() => {
                    if (isDone) return true;
                    if (step.kind === 'listening' || step.kind === 'speaking') {
                      return !isEvidenceMet(learner.id, today, step.kind);
                    }
                    return false;
                  })()}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
