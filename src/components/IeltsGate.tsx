import type {ReactNode} from 'react';
import {Button} from '@curialy/ui/Button';
import {useProgress} from '../state/ProgressContext';
import {useLearner} from '../screens/learnerContext';
import {inferLearnerLevel} from '../lib/guidedDay';
import {IELTS_LOCKED_COPY, ieltsUnlocked} from '../lib/ieltsGate';

/**
 * Wraps an IELTS screen: below B2 the learner sees an Uzbek notice and the level exercises,
 * never a band figure (ROADMAP Phase 7, design direction).
 */
export function IeltsGate({children}: {children: ReactNode}) {
  const {learner, track} = useLearner();
  const {get} = useProgress();
  const level = inferLearnerLevel(get(learner.id, track.id), track);
  if (ieltsUnlocked(level)) return <>{children}</>;
  return (
    <main className="screen tab-screen" id="main">
      <section className="card placement-card" aria-labelledby="ielts-locked-title">
        <h1 className="screen-title" id="ielts-locked-title">
          {IELTS_LOCKED_COPY.title}
        </h1>
        <p>{IELTS_LOCKED_COPY.body}</p>
        <Button label={IELTS_LOCKED_COPY.action} variant="primary" size="lg" width="100%" href={`/learn/${learner.id}/exam`} />
      </section>
    </main>
  );
}
