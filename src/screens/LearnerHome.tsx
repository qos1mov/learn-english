import {useState} from 'react';
import {Link} from 'react-router';
import {Button} from '@curialy/ui/Button';
import {ProgressBar} from '@curialy/ui/ProgressBar';
import {CheckIcon, LockClosedIcon, PlayIcon} from '@heroicons/react/24/solid';
import type {Lesson} from '../content/types';
import {isAtRisk} from '../lib/streak';
import {useProgress} from '../state/ProgressContext';
import {dueCount, lessonStatuses, lessonsToday, nextLesson, streakNow, todayGoalDone, type LessonStatus} from '../state/selectors';
import {StreakChip} from '../components/StreakChip';
import {useLearner} from './learnerContext';
import {WelcomeChoice} from './WelcomeChoice';
import {needsOnboarding} from '../lib/onboarding';

const ROLE_NAME = {subject: 'Kim', verb: 'Harakat', object: 'Nima', time: 'Qachon'} as const;

function PathNode({lesson, status, prev, href}: {lesson: Lesson; status: LessonStatus; prev?: Lesson; href: string}) {
  const icon = status === 'done' ? <CheckIcon aria-hidden="true" /> : status === 'current' ? <PlayIcon aria-hidden="true" /> : <LockClosedIcon aria-hidden="true" />;
  const label = (
    <>
      <span className="path-dot">{icon}</span>
      <span className="path-label">
        <span className="path-title">{lesson.title}</span>
        <span className="path-state">
          {status === 'done' ? 'Bajarildi · qayta o‘ynash' : status === 'current' ? `Keyingi · taxminan ${lesson.minutes} daqiqa` : `Avval "${prev?.title ?? 'oldingi dars'}" darsini tugating`}
        </span>
      </span>
    </>
  );
  if (status === 'locked') {
    return (
      <div className="path-node is-locked" aria-disabled="true">
        {label}
      </div>
    );
  }
  return (
    <Link className={`path-node is-${status}`} to={href} aria-current={status === 'current' ? 'step' : undefined} viewTransition>
      {label}
    </Link>
  );
}

/** #/learn/:id — streak, today's goal, ONE "Continue" action, then the path. */
export function LearnerHome() {
  const {learner, track, today} = useLearner();
  const {get} = useProgress();
  const p = get(learner.id);
  const base = `/learn/${learner.id}`;
  const streak = streakNow(p, today);
  const atRisk = isAtRisk(p.streak, today);
  const due = dueCount(p, today);
  const {lesson: next, allDone} = nextLesson(track, p);
  const statuses = lessonStatuses(track, p);
  const doneToday = Math.min(lessonsToday(p, today), track.dailyGoal.lessons);
  const goalDone = todayGoalDone(track, p, today);
  let prev: Lesson | undefined;
  const [firstRun, setFirstRun] = useState(() => needsOnboarding(learner.id, Object.keys(p.completed).length));
  if (firstRun) {
    const first = track.units.flatMap(u => u.lessons)[0] ?? next;
    return (
      <WelcomeChoice
        learnerId={learner.id}
        name={learner.nickname ?? learner.name}
        firstLessonHref={`${base}/lesson/${first.id}`}
        placementHref={`${base}/placement`}
        onChosen={() => setFirstRun(false)}
      />
    );
  }

  return (
    <main className="screen tab-screen" id="main">
      <header className="learner-top">
        <div className="screen-head">
          <h1 className="screen-title">Salom, {learner.nickname ?? learner.name}</h1>
          <StreakChip count={streak} active={p.streak.lastActive === today} />
        </div>
        {atRisk ? <p className="streak-risk">Bugun bitta dars seriyani davom ettiradi.</p> : null}
        <div className="today-goal">
          <ProgressBar
            label="Bugungi maqsad"
            value={doneToday}
            max={track.dailyGoal.lessons}
            variant={goalDone ? 'success' : 'accent'}
            hasValueLabel
            formatValueLabel={(v: number, max: number) => `${v} / ${max} dars`}
          />
          <p className="today-goal-text">{goalDone ? 'Bugungi maqsad bajarildi. Barakalla!' : 'Bitta dars seriyani davom ettiradi.'}</p>
        </div>
      </header>

      <div className="home-actions">
        <Button
          label={allDone ? `Qayta mashq: ${next.title}` : `Davom ettirish: ${next.title}`}
          variant="primary"
          size="lg"
          width="100%"
          href={`${base}/lesson/${next.id}`}
        />
        {due > 0 ? <Button label={`Takrorlash · ${due} ta`} variant="secondary" size="lg" width="100%" href={`${base}/review`} /> : null}
      </div>

      <section className="ielts-hub" aria-labelledby="ielts-hub-title">
        <div className="ielts-hub-head">
          <h2 className="section-title" id="ielts-hub-title">
            IELTS 9.0 Studio
          </h2>
          <Link className="ielts-hub-placement" to={`${base}/placement`} viewTransition>
            Darajamni aniqlash
          </Link>
          <Link className="ielts-hub-placement" to={`${base}/exam`} viewTransition>
            Daraja mashqlari
          </Link>
        </div>
        <div className="ielts-hub-grid">
          <Link className="ielts-hub-card" to={`${base}/reading`} viewTransition>
            <span className="ielts-hub-tag">Reading Lab</span>
            <strong>Matn va tuzoq tahlili</strong>
            <span className="muted">TFNG, Matching, Evidence Locator</span>
          </Link>
          <Link className="ielts-hub-card" to={`${base}/listening`} viewTransition>
            <span className="ielts-hub-tag">Listening Studio</span>
            <strong>Part 1–4 Audio &amp; Transcript</strong>
            <span className="muted">Tezlik nazorati va Trap Radar</span>
          </Link>
          <Link className="ielts-hub-card" to={`${base}/speaking`} viewTransition>
            <span className="ielts-hub-tag">Speaking Simulator</span>
            <strong>Part 1–3 &amp; Band 9 namuna</strong>
            <span className="muted">1 daqiqa tayyorgarlik, jonli tahlil</span>
          </Link>
          <Link className="ielts-hub-card" to={`${base}/writing`} viewTransition>
            <span className="ielts-hub-tag">Writing Coach</span>
            <strong>Task 1 &amp; Task 2 · Band 9</strong>
            <span className="muted">4 mezon va Band 9 qayta yozish</span>
          </Link>
        </div>
      </section>

      <section className="path" aria-labelledby="path-title">
        <h2 className="section-title" id="path-title">
          Mening yo‘lim
        </h2>
        {track.units.map(unit => {
          const soon = unit.status === 'coming-soon' || unit.lessons.length === 0;
          if (soon) {
            return (
              <div key={unit.id} className="path-unit coming-soon">
                <div className="path-unit-head">
                  <span className="unit-tag">Tez orada</span>
                  <h3 className="section-title">{unit.title}</h3>
                </div>
              </div>
            );
          }
          const done = unit.lessons.filter(l => p.completed[l.id]).length;
          return (
            <div key={unit.id} className={`path-unit role-${unit.role}`}>
              <div className="path-unit-head">
                <span className={`unit-tag role-tag-${unit.role}`}>
                  {unit.level ? `${unit.level} · ` : ''}{ROLE_NAME[unit.role]} · {done} / {unit.lessons.length} bajarildi
                </span>
                <h3 className="section-title">{unit.title}</h3>
                {unit.description ? <p className="muted">{unit.description}</p> : null}
              </div>
              <ol className="path-list">
                {unit.lessons.map(lesson => {
                  const before = prev;
                  prev = lesson;
                  return (
                    <li key={lesson.id}>
                      <PathNode lesson={lesson} status={statuses.get(lesson.id) ?? 'locked'} prev={before} href={`${base}/lesson/${lesson.id}`} />
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </section>
    </main>
  );
}

