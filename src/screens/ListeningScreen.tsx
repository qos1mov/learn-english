import {useEffect, useMemo, useRef, useState} from 'react';
import {Button} from '@curialy/ui/Button';
import {
  LISTENING_SECTIONS,
  type ListeningQuestion,
  type ListeningSection,
} from '../content/listeningTests';
import {gradeListeningAttempt, type ListeningGradeResult} from '../lib/listening';
import {isSpeechAvailable, primeAudio, speak, stopSpeaking} from '../lib/speech';
import {recordEvidence} from '../lib/evidence';
import {useLearner} from './learnerContext';
import {attemptKey} from '../lib/attempts';
import {DoneBefore, DoneMark, useAttempt, useAttempts, useRecordAttempt} from '../components/DoneBefore';
import '../theme/ielts.css';

type ListeningMode = 'exam' | 'practice';
type PlaybackSpeed = 0.75 | 1.0 | 1.15;

const SPEEDS: PlaybackSpeed[] = [0.75, 1.0, 1.15];

function questionTypeLabel(type: ListeningQuestion['type']): string {
  switch (type) {
    case 'gap':
      return 'Note Completion';
    case 'mcq':
      return 'Multiple Choice';
    case 'matching':
      return 'Matching';
  }
}

function ListeningWorkspace({section}: {section: ListeningSection}) {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const attempt = useAttempt(attemptKey('listening', section.id));
  const recordAttempt = useRecordAttempt();
  const [mode, setMode] = useState<ListeningMode>('exam');
  const [speed, setSpeed] = useState<PlaybackSpeed>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLine, setActiveLine] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grade, setGrade] = useState<ListeningGradeResult | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  const playTokenRef = useRef(0);
  const speedRef = useRef<PlaybackSpeed>(speed);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    return () => {
      playTokenRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const selectedQuestion = useMemo(
    () => section.questions.find(q => q.id === selectedQuestionId) ?? null,
    [section.questions, selectedQuestionId],
  );

  const pausePlayback = () => {
    playTokenRef.current += 1;
    stopSpeaking();
    setIsPlaying(false);
  };

  const playFrom = async (startIndex: number) => {
    primeAudio();
    const token = ++playTokenRef.current;
    setIsPlaying(true);

    for (let i = startIndex; i < section.transcript.length; i += 1) {
      if (playTokenRef.current !== token) return;
      setActiveLine(i);
      const line = section.transcript[i];
      await speak(line.text, {rate: speedRef.current});
      if (playTokenRef.current !== token) return;
    }

    if (playTokenRef.current === token) {
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      pausePlayback();
      return;
    }
    const startAt = activeLine >= section.transcript.length - 1 ? 0 : activeLine;
    void playFrom(startAt);
  };

  const restartAudio = () => {
    pausePlayback();
    setActiveLine(0);
    void playFrom(0);
  };

  const playSingleLine = (index: number) => {
    pausePlayback();
    setActiveLine(index);
    primeAudio();
    const token = ++playTokenRef.current;
    setIsPlaying(true);
    void speak(section.transcript[index].text, {rate: speedRef.current}).then(() => {
      if (playTokenRef.current === token) setIsPlaying(false);
    });
  };

  const setAnswer = (questionId: string, value: string) => {
    if (grade) return;
    setAnswers(prev => ({...prev, [questionId]: value}));
  };

  const handleSubmit = () => {
    pausePlayback();
    const result = gradeListeningAttempt(section, answers);
    setGrade(result);
    // Guided Day proof: every question answered, then checked.
    if (ctx && section.questions.every(q => (answers[q.id] ?? '').trim() !== '')) {
      recordEvidence(ctx.learner.id, ctx.today, 'listening', section.id, 1);
    }
    if (section.questions.some(q => (answers[q.id] ?? '').trim() !== '')) {
      recordAttempt(attemptKey('listening', section.id), {score: result.correct, total: result.total});
    }
    const firstWrong = section.questions.find(q => !result.byQuestion[q.id]?.isCorrect);
    const focusQ = firstWrong ?? section.questions[0];
    if (focusQ) setSelectedQuestionId(focusQ.id);
  };

  const handleReset = () => {
    pausePlayback();
    setActiveLine(0);
    setAnswers({});
    setGrade(null);
    setSelectedQuestionId(null);
  };

  const jumpToTrapLine = (question: ListeningQuestion) => {
    setSelectedQuestionId(question.id);
    const el = lineRefs.current[question.transcriptLineIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  const showTranscript = mode === 'practice' || Boolean(grade);
  const progressPct = Math.round(((activeLine + 1) / section.transcript.length) * 100);
  const currentLine = section.transcript[activeLine];
  const speechReady = isSpeechAvailable();

  return (
    <>
      <DoneBefore attempt={attempt} />
      <section className="ielts-player" aria-label="Audio player">
        <div className="ielts-player-row">
          <div>
            <div className="ielts-q-head">
              <span className="ielts-badge">Part {section.part} · {section.bandRange}</span>
            </div>
            <h2 className="ielts-passage-title">{section.title}</h2>
            <p className="muted">{section.contextUz}</p>
          </div>

          <div className="ielts-passage-tabs" role="group" aria-label="Rejim">
            <button
              type="button"
              className="ielts-pill"
              aria-pressed={mode === 'exam'}
              onClick={() => setMode('exam')}
            >
              Exam Mode
            </button>
            <button
              type="button"
              className="ielts-pill"
              aria-pressed={mode === 'practice'}
              onClick={() => setMode('practice')}
            >
              Practice Mode
            </button>
          </div>
        </div>

        <div className="ielts-player-row">
          <div className="ielts-tfng-row">
            <Button
              label={isPlaying ? 'Pauza' : activeLine > 0 ? 'Davom ettirish' : 'Audioni boshlash'}
              variant="primary"
              size="lg"
              onClick={togglePlay}
            />
            <Button label="Boshidan" variant="secondary" size="lg" onClick={restartAudio} />
          </div>

          <div className="ielts-tfng-row" role="group" aria-label="Tezlik">
            {SPEEDS.map(s => (
              <button
                key={s}
                type="button"
                className="ielts-pill"
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
              >
                {s.toFixed(2).replace(/\.00$/, '.0')}x
              </button>
            ))}
          </div>
        </div>

        <div className="ielts-progress-track" aria-hidden="true">
          <div className="ielts-progress-fill" style={{width: `${progressPct}%`}} />
        </div>

        <div className="ielts-q-head">
          <span className="muted">
            Qator {activeLine + 1} / {section.transcript.length} · <strong>{currentLine?.speaker}</strong>
          </span>
          {!speechReady ? (
            <span className="muted">Brauzer ovozi topilmadi — Practice Mode orqali matnni o‘qing.</span>
          ) : null}
        </div>
      </section>

      {grade ? (
        <section className="ielts-band-card" aria-label="Listening natijasi">
          <div>
            <p className="ielts-band-score">Band {grade.band.toFixed(1)}</p>
            <p className="muted">
              To‘g‘ri javoblar: <strong>{grade.correct} / {grade.total}</strong> ({grade.percentage}%)
            </p>
          </div>
          <p className="muted">
            <strong>Trap Radar:</strong> har bir savolni bosing — transkriptdagi chalg‘ituvchi qator va o‘zbekcha izoh ochiladi.
          </p>
        </section>
      ) : null}

      <div className="ielts-listening-grid">
        <section className="ielts-panel" aria-label="Transcript">
          <div className="ielts-q-head">
            <h2 className="section-title">Transkript</h2>
            <span className="muted">
              {showTranscript ? 'Qatorga bosib tinglang' : 'Exam Mode: topshirgandan keyin ochiladi'}
            </span>
          </div>

          {showTranscript ? (
            <div className="ielts-transcript-list">
              {section.transcript.map((line, idx) => {
                const isSpeakingLine = isPlaying && activeLine === idx;
                const isTrapFocus = Boolean(grade && selectedQuestion?.transcriptLineIndex === idx);
                return (
                  <button
                    key={`${idx}-${line.speaker}`}
                    ref={el => {
                      lineRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`ielts-transcript-line ${isSpeakingLine ? 'is-speaking' : ''} ${isTrapFocus ? 'is-trap-focus' : ''}`}
                    onClick={() => playSingleLine(idx)}
                  >
                    <span className="ielts-speaker">
                      {idx + 1}. {line.speaker}
                    </span>
                    <span>{line.text}</span>
                    {line.paraphraseNoteUz ? (
                      <span className="ielts-paraphrase-note">Eslatma: {line.paraphraseNoteUz}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="muted">
              Imtihon rejimida transkript yashirilgan. Audioni tinglab savollarni yeching yoki mashq uchun <strong>Practice Mode</strong> ga o‘ting.
            </p>
          )}
        </section>

        <section className="ielts-panel" aria-label="Listening questions">
          <h2 className="section-title">Savollar ({section.questions.length})</h2>

          <div className="ielts-question-list">
            {section.questions.map((q, index) => {
              const qGrade = grade?.byQuestion[q.id];
              const isSelected = selectedQuestionId === q.id;
              const userVal = answers[q.id] ?? '';
              const statusClass = qGrade ? (qGrade.isCorrect ? 'is-correct' : 'is-wrong') : '';
              return (
                <article
                  key={q.id}
                  className={`ielts-question-card ${statusClass} ${isSelected ? 'is-selected' : ''}`}
                >
                  <div className="ielts-q-head">
                    <span className="ielts-q-num">Savol {index + 1}</span>
                    <span className="ielts-q-type">{questionTypeLabel(q.type)}</span>
                  </div>
                  <p className="ielts-q-prompt">{q.prompt}</p>

                  {(q.type === 'mcq' || q.type === 'matching') && q.options ? (
                    <div className="ielts-option-list" role="group" aria-label={`Savol ${index + 1} variantlari`}>
                      {q.options.map(opt => (
                        <button
                          key={opt}
                          type="button"
                          className="ielts-option-btn"
                          aria-pressed={userVal === opt}
                          onClick={() => setAnswer(q.id, opt)}
                          disabled={Boolean(grade)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {q.type === 'gap' ? (
                    <input
                      type="text"
                      className="ielts-gap-input"
                      value={userVal}
                      onChange={e => setAnswer(q.id, e.target.value)}
                      placeholder={
                        q.wordLimit === 1
                          ? '1 ta so‘z yoki raqam yozing...'
                          : `${q.wordLimit ?? 2} tagacha so‘z yozing...`
                      }
                      disabled={Boolean(grade)}
                      aria-label={`Savol ${index + 1} javobi`}
                    />
                  ) : null}

                  {qGrade ? (
                    <div className="ielts-trap-box">
                      <div className="ielts-q-head">
                        <strong>
                          {qGrade.isCorrect ? 'To‘g‘ri!' : `To‘g‘ri javob: ${q.correctAnswer}`}
                        </strong>
                        <Button
                          label={`Qator ${q.transcriptLineIndex + 1} ni ko‘rish`}
                          variant={isSelected ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => jumpToTrapLine(q)}
                        />
                      </div>
                      <p>{q.trapExplanationUz}</p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {!grade ? (
            <Button
              label="Tekshirish va Trap Radar ni ochish"
              variant="primary"
              size="lg"
              onClick={handleSubmit}
            />
          ) : (
            <Button label="Qaytadan yechish" variant="secondary" size="lg" onClick={handleReset} />
          )}
        </section>
      </div>
    </>
  );
}

/** #/learn/:id/listening — IELTS Listening Studio with speech synthesis, Exam/Practice modes, and Trap Radar. */
export function ListeningScreen() {
  const [activeId, setActiveId] = useState(LISTENING_SECTIONS[0].id);
  const section = LISTENING_SECTIONS.find(s => s.id === activeId) ?? LISTENING_SECTIONS[0];
  const attempts = useAttempts();

  return (
    <main className="screen tab-screen ielts-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">IELTS Listening Studio</h1>
        <span className="muted">Tinglang, javob yozing va Trap Radar bilan chalg‘ituvchi tuzoqlarni fosh qiling.</span>
      </header>

      <div className="ielts-passage-tabs" role="tablist" aria-label="Listening sections">
        {LISTENING_SECTIONS.map(s => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === section.id}
            className="ielts-pill"
            onClick={() => setActiveId(s.id)}
          >
            Part {s.part} · {s.bandRange}
            <DoneMark attempt={attempts[attemptKey('listening', s.id)]} />
          </button>
        ))}
      </div>

      <ListeningWorkspace key={section.id} section={section} />
    </main>
  );
}
