import {useState} from 'react';
import {Button} from '@curialy/ui/Button';
import {ProgressBar} from '@curialy/ui/ProgressBar';
import {PlayButton} from '../components/PlayButton';
import {isAudioAvailable} from '../lib/speech';
import {PLACEMENT_QUESTIONS, type PlacementQuestion} from '../content/placementTest';
import {
  maxRemaining,
  nextQuestion,
  scorePlacement,
  toRecord,
  type PlacementAnswer,
  type PlacementResult,
} from '../lib/placement';
import {savePlacement} from '../lib/placementStore';
import {useProgress} from '../state/ProgressContext';
import {nextLesson} from '../state/selectors';
import {useLearner} from './learnerContext';

export interface PlacementScreenProps {
  onComplete?: (result: PlacementResult) => void;
}

type Phase = 'intro' | 'quiz' | 'result';

const LEVEL_UZ: Record<PlacementResult['recommended'], string> = {
  A1: "A1 — boshlang'ich",
  A2: "A2 — elementar",
  B1: "B1 — o'rta",
  B2: "B2 — o'rtadan yuqori",
  C1: 'C1 — ilg‘or',
  C2: 'C2 — mukammal',
};

function answerText(q: PlacementQuestion, a: PlacementAnswer): string {
  if (a === 'dontKnow') return 'Bilmayman';
  if (a === 'skip') return 'O‘tkazib yuborildi';
  if (typeof a === 'number' && q.options[a] !== undefined) return q.options[a];
  return 'Javob berilmadi';
}

/**
 * #/learn/:id/placement — staged, A1-first placement (ROADMAP section 4).
 * One question per screen; 'Bilmayman' and skip are neutral; 'Noldan boshlayman' is always offered.
 */
export function PlacementScreen({onComplete}: PlacementScreenProps = {}) {
  const {learner, track} = useLearner();
  const {get} = useProgress();
  const base = `/learn/${learner.id}`;
  const first = track.units.flatMap(u => u.lessons)[0];
  const {lesson: next} = nextLesson(track, get(learner.id));
  const firstHref = first ? `${base}/lesson/${first.id}` : base;

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<Record<string, PlacementAnswer>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);

  const current = phase === 'quiz' ? nextQuestion(answers) : null;
  const askedCount = Object.keys(answers).length;
  const ceiling = askedCount + maxRemaining(answers);

  function start() {
    setAnswers({});
    setSelected(null);
    setResult(null);
    setPhase('quiz');
  }

  function record(q: PlacementQuestion, a: PlacementAnswer) {
    const nextAnswers = {...answers, [q.id]: a};
    setAnswers(nextAnswers);
    setSelected(null);
    if (!nextQuestion(nextAnswers)) {
      const scored = scorePlacement(nextAnswers);
      savePlacement(learner.id, toRecord(nextAnswers, scored, new Date()));
      setResult(scored);
      setPhase('result');
      onComplete?.(scored);
    }
  }

  if (phase === 'intro') {
    return (
      <main className="screen tab-screen" id="main">
        <header className="screen-head">
          <h1 className="screen-title">Qayerdan boshlaymiz?</h1>
        </header>
        <section className="card placement-card" aria-label="Boshlash usuli">
          <p className="placement-lead">
            Ingliz tilini endi boshlayotgan bo‘lsangiz, test shart emas — birinchi darsdan boshlang.
          </p>
          <Button label="Noldan boshlayman" variant="primary" size="lg" width="100%" href={firstHref} />
          <p className="placement-lead muted">
            Biroz bilsangiz, qisqa test darajangizni taxminan aniqlaydi. Avval eng oson savollar keladi; bilmagan savolga
            «Bilmayman» deb javob bering — bu xato hisoblanmaydi.
          </p>
          <Button label="Testni boshlash" variant="secondary" size="lg" width="100%" onClick={start} />
        </section>
      </main>
    );
  }

  if (phase === 'quiz' && current) {
    return (
      <main className="screen tab-screen" id="main">
        <header className="screen-head placement-head">
          <h1 className="screen-title">Daraja testi</h1>
          <ProgressBar
            label="Savollar"
            value={askedCount + 1}
            max={Math.max(ceiling, askedCount + 1)}
            variant="accent"
            hasValueLabel
            formatValueLabel={(v: number) => `${v}-savol`}
          />
        </header>
        <section className="card placement-card" aria-live="polite">
          {current.instructionUz ? <p className="placement-instruction">{current.instructionUz}</p> : null}
          {current.passage ? (
            <blockquote className="placement-passage" lang="en">
              {current.passage}
            </blockquote>
          ) : null}
          {current.audioText ? (
            <div className="placement-audio">
              <PlayButton key={current.id} text={current.audioText} rate={0.9} label="Eshitish" slow />
            </div>
          ) : null}
          {current.audioText && isAudioAvailable(undefined, current.audioText) ? (
            <h2 className="section-title placement-question">Nimani eshitdingiz?</h2>
          ) : (
            <h2 className="section-title placement-question" lang={current.stage === 'C' || current.audioText || !current.instructionUz?.includes('inglizchasini') ? 'en' : 'uz'}>
              {current.question}
            </h2>
          )}
          <div className="choice-grid" role="radiogroup" aria-label="Javob variantlari">
            {current.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected === idx}
                className={`choice${selected === idx ? ' is-selected' : ''}`}
                onClick={() => setSelected(idx)}
                lang={current.stage === 'A' && (current.skill === 'vocab' || current.skill === 'listening') ? 'uz' : 'en'}
              >
                <span className="choice-text">{opt}</span>
              </button>
            ))}
          </div>
          <Button
            label="Keyingisi"
            variant="primary"
            size="lg"
            width="100%"
            isDisabled={selected === null}
            onClick={() => selected !== null && record(current, selected)}
          />
          <div className="placement-neutral">
            <Button label="Bilmayman" variant="secondary" size="lg" onClick={() => record(current, 'dontKnow')} />
            <Button label="O‘tkazib yuborish" variant="secondary" size="lg" onClick={() => record(current, 'skip')} />
          </div>
        </section>
      </main>
    );
  }

  if (!result) return null;
  const startHref = result.startFromZero ? firstHref : `${base}/lesson/${next.id}`;

  return (
    <main className="screen tab-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">Tavsiya etilgan boshlang‘ich daraja</h1>
      </header>
      <section className="card placement-card" aria-label="Natija">
        <p className="placement-level">{LEVEL_UZ[result.recommended]}</p>
        <p className="placement-lead">
          {result.startFromZero
            ? 'Birinchi darsdan boshlash eng to‘g‘ri yo‘l. Har bir dars qisqa va o‘zbek tilida tushuntiriladi.'
            : 'Bu taxminiy tavsiya, rasmiy CEFR yoki IELTS bahosi emas. Darslar davomida darajangiz aniqlashib boradi.'}
        </p>
        <p className="placement-count">
          To‘g‘ri javoblar: {result.correctCount} / {result.askedCount}
        </p>
        <Button label="Darsni boshlash" variant="primary" size="lg" width="100%" href={startHref} />
        {result.startFromZero ? null : (
          <Button label="Noldan boshlayman" variant="secondary" size="lg" width="100%" href={firstHref} />
        )}
      </section>

      {result.missed.length > 0 ? (
        <section className="card placement-card" aria-labelledby="placement-missed">
          <h2 className="section-title" id="placement-missed">
            Takrorlash uchun ({result.missed.length})
          </h2>
          <ul className="placement-missed">
            {result.missed.map(({question, answer}) => (
              <li key={question.id}>
                <strong lang="en">{question.question}</strong>
                <span>Sizning javobingiz: {answerText(question, answer)}</span>
                <span>
                  To‘g‘ri javob: <span lang="en">{question.options[question.correctIndex]}</span>
                </span>
                <span>{question.explanationUz}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Button label="Testni qaytadan topshirish" variant="secondary" size="lg" width="100%" onClick={start} />
      <p className="muted placement-foot">Jami bankda {PLACEMENT_QUESTIONS.length} ta savol bor; sizga faqat kerakli qismi beriladi.</p>
    </main>
  );
}
