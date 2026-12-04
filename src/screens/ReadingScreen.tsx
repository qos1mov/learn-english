import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Button} from '@curialy/ui/Button';
import {
  READING_PASSAGES,
  type ReadingParagraphId,
  type ReadingPassage,
  type ReadingQuestion,
  type ReadingVocabItem,
} from '../content/readingPassages';
import {
  formatReadingTimer,
  gradeReadingAttempt,
  type ReadingGradeResult,
} from '../lib/reading';
import {attemptKey} from '../lib/attempts';
import {DoneBefore, DoneMark, useAttempt, useAttempts, useRecordAttempt} from '../components/DoneBefore';
import '../theme/ielts.css';

type MobileTab = 'matn' | 'savollar';

function questionTypeLabel(type: ReadingQuestion['type']): string {
  switch (type) {
    case 'tfng':
      return 'True / False / Not Given';
    case 'mcq':
      return 'Multiple Choice';
    case 'heading':
      return 'Matching Headings';
    case 'gap':
      return 'Gap Completion';
  }
}

/**
 * Renders a paragraph's text with optional inline Uzbek vocabulary buttons
 * and optional Evidence Locator <mark> highlight.
 */
function renderParagraphContent(
  text: string,
  vocabulary: ReadingVocabItem[],
  evidenceQuote: string | null,
  onSelectVocab: (item: ReadingVocabItem) => void,
): ReactNode {
  if (evidenceQuote) {
    const idx = text.indexOf(evidenceQuote);
    if (idx !== -1) {
      const before = text.slice(0, idx);
      const after = text.slice(idx + evidenceQuote.length);
      return (
        <>
          {before}
          <mark className="ielts-evidence-mark">{evidenceQuote}</mark>
          {after}
        </>
      );
    }
  }

  if (vocabulary.length === 0) return text;

  const escaped = vocabulary.map(v => v.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const vocabMap = new Map(vocabulary.map(v => [v.word.toLowerCase(), v]));

  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const matchedWord = match[0];
    const item = vocabMap.get(matchedWord.toLowerCase());
    if (item) {
      parts.push(
        <button
          key={`${match.index}-${matchedWord}`}
          type="button"
          className="ielts-vocab-inline"
          onClick={() => onSelectVocab(item)}
          title={`${item.word} — ${item.meaningUz}`}
        >
          {matchedWord}
        </button>,
      );
    } else {
      parts.push(matchedWord);
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function PassageWorkspace({passage}: {passage: ReadingPassage}) {
  const [mobileTab, setMobileTab] = useState<MobileTab>('matn');
  const [secondsLeft, setSecondsLeft] = useState(passage.recommendedMinutes * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [highlightedParas, setHighlightedParas] = useState<Set<ReadingParagraphId>>(() => new Set());
  const [activeVocab, setActiveVocab] = useState<ReadingVocabItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grade, setGrade] = useState<ReadingGradeResult | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  const paraRefs = useRef<Partial<Record<ReadingParagraphId, HTMLDivElement | null>>>({});
  const attempt = useAttempt(attemptKey('reading', passage.id));
  const recordAttempt = useRecordAttempt();

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const selectedQuestion = useMemo(
    () => passage.questions.find(q => q.id === selectedQuestionId) ?? null,
    [passage.questions, selectedQuestionId],
  );

  const toggleParagraphHighlight = (id: ReadingParagraphId) => {
    setHighlightedParas(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const setAnswer = (questionId: string, value: string) => {
    if (grade) return;
    setAnswers(prev => ({...prev, [questionId]: value}));
  };

  const handleSubmit = () => {
    setTimerRunning(false);
    const result = gradeReadingAttempt(passage, answers);
    setGrade(result);
    // Saved (and synced) so the passage shows as done before, with the best score.
    if (passage.questions.some(q => (answers[q.id] ?? '').trim() !== '')) {
      recordAttempt(attemptKey('reading', passage.id), {score: result.correct, total: result.total});
    }
    const firstWrong = passage.questions.find(q => !result.byQuestion[q.id]?.isCorrect);
    const focusQ = firstWrong ?? passage.questions[0];
    if (focusQ) setSelectedQuestionId(focusQ.id);
  };

  const handleReset = () => {
    setAnswers({});
    setGrade(null);
    setSelectedQuestionId(null);
    setSecondsLeft(passage.recommendedMinutes * 60);
    setTimerRunning(false);
    setHighlightedParas(new Set());
  };

  const focusEvidence = (question: ReadingQuestion) => {
    setSelectedQuestionId(question.id);
    setMobileTab('matn');
    const el = paraRefs.current[question.evidenceParagraphId];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  const answeredCount = passage.questions.filter(q => (answers[q.id] ?? '').trim().length > 0).length;

  return (
    <>
      <DoneBefore attempt={attempt} />
      <div className="ielts-toolbar">
        <div className="ielts-timer-bar" role="timer" aria-label={`Qolgan vaqt ${formatReadingTimer(secondsLeft)}`}>
          <span className={`ielts-timer-clock ${secondsLeft <= 120 ? 'is-low' : ''}`}>
            {formatReadingTimer(secondsLeft)}
          </span>
          <Button
            label={timerRunning ? 'Pauza' : secondsLeft < passage.recommendedMinutes * 60 ? 'Davom etish' : 'Taymerni boshlash'}
            variant="ghost"
            size="sm"
            onClick={() => setTimerRunning(r => !r)}
            isDisabled={secondsLeft === 0 || Boolean(grade)}
          />
          <Button label="Qayta boshlash" variant="ghost" size="sm" onClick={handleReset} />
        </div>

        <div className="ielts-mobile-tabs" role="tablist" aria-label="Bo'limni tanlang">
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'matn'}
            className="ielts-pill"
            onClick={() => setMobileTab('matn')}
          >
            Matn
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'savollar'}
            className="ielts-pill"
            onClick={() => setMobileTab('savollar')}
          >
            Savollar ({answeredCount}/{passage.questions.length})
          </button>
        </div>
      </div>

      {grade ? (
        <section className="ielts-band-card" aria-label="Natija">
          <div>
            <p className="ielts-band-score">Band {grade.band.toFixed(1)}</p>
            <p className="muted">
              To‘g‘ri javoblar: <strong>{grade.correct} / {grade.total}</strong> ({grade.percentage}%)
            </p>
          </div>
          <p className="muted">
            Istalgan savolni bosing — <strong>Dalil joyi (Evidence Locator)</strong> va o‘zbekcha tuzoq izohi ochiladi.
          </p>
        </section>
      ) : null}

      <div className="ielts-reading-grid">
        <section
          className={`ielts-panel ielts-reading-passage-pane ${mobileTab !== 'matn' ? 'ielts-mobile-hidden' : ''}`}
          aria-label="Reading passage"
        >
          <header className="ielts-passage-header">
            <div className="ielts-q-head">
              <span className="ielts-badge">{passage.bandRange}</span>
              <span className="muted">{passage.topicUz}</span>
            </div>
            <h2 className="ielts-passage-title">{passage.title}</h2>
            <p className="muted">{passage.subtitle}</p>
          </header>

          <div className="ielts-vocab-strip">
            <span className="muted">
              Akademik lug‘at (so‘zga bosing — o‘zbekcha ma’nosi chiqadi; paragraf harfiga bosib belgilang):
            </span>
            <div className="ielts-vocab-chips">
              {passage.vocabulary.map(item => (
                <button
                  key={item.word}
                  type="button"
                  className={`ielts-vocab-chip ${activeVocab?.word === item.word ? 'is-active' : ''}`}
                  onClick={() => setActiveVocab(prev => (prev?.word === item.word ? null : item))}
                >
                  {item.word}
                </button>
              ))}
            </div>
            {activeVocab ? (
              <div className="ielts-vocab-card" role="status">
                <strong>{activeVocab.word}</strong> <span className="muted">{activeVocab.ipa}</span> — {activeVocab.meaningUz}
              </div>
            ) : null}
          </div>

          {passage.paragraphs.map(para => {
            const isEvidenceFocus = Boolean(grade && selectedQuestion?.evidenceParagraphId === para.id);
            const isHighlighted = highlightedParas.has(para.id);
            const evidenceQuote = isEvidenceFocus && selectedQuestion ? selectedQuestion.evidenceQuote : null;
            return (
              <div
                key={para.id}
                ref={el => {
                  paraRefs.current[para.id] = el;
                }}
                className={`ielts-paragraph ${isHighlighted ? 'is-highlighted' : ''} ${isEvidenceFocus ? 'is-evidence-focus' : ''}`}
              >
                <button
                  type="button"
                  className="ielts-para-btn"
                  onClick={() => toggleParagraphHighlight(para.id)}
                  aria-pressed={isHighlighted}
                  title={`Paragraf ${para.id} ni belgilash`}
                >
                  {para.id}
                </button>
                <p className="ielts-para-text">
                  {renderParagraphContent(para.text, passage.vocabulary, evidenceQuote, setActiveVocab)}
                </p>
              </div>
            );
          })}
        </section>

        <section
          className={`ielts-panel ${mobileTab !== 'savollar' ? 'ielts-mobile-hidden' : ''}`}
          aria-label="Reading questions"
        >
          <div className="ielts-q-head">
            <h2 className="section-title">Savollar ({passage.questions.length})</h2>
            <span className="muted">{answeredCount} ta belgilandi</span>
          </div>

          <div className="ielts-question-list">
            {passage.questions.map((q, index) => {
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

                  {q.type === 'tfng' && q.options ? (
                    <div className="ielts-tfng-row" role="group" aria-label={`Savol ${index + 1} javoblari`}>
                      {q.options.map(opt => (
                        <button
                          key={opt}
                          type="button"
                          className="ielts-pill"
                          aria-pressed={userVal === opt}
                          onClick={() => setAnswer(q.id, opt)}
                          disabled={Boolean(grade)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {(q.type === 'mcq' || q.type === 'heading') && q.options ? (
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
                    <div>
                      <input
                        type="text"
                        className="ielts-gap-input"
                        value={userVal}
                        onChange={e => setAnswer(q.id, e.target.value)}
                        placeholder={
                          q.wordLimit === 1
                            ? 'Matndan 1 ta so‘z yozing...'
                            : `Matndan ${q.wordLimit ?? 2} tagacha so‘z yozing...`
                        }
                        disabled={Boolean(grade)}
                        aria-label={`Savol ${index + 1} javobi`}
                      />
                    </div>
                  ) : null}

                  {qGrade ? (
                    <div className="ielts-trap-box">
                      <div className="ielts-q-head">
                        <strong>
                          {qGrade.isCorrect ? 'To‘g‘ri!' : `To‘g‘ri javob: ${q.correctAnswer}`}
                        </strong>
                        <Button
                          label={`Dalil (${q.evidenceParagraphId})`}
                          variant={isSelected ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => focusEvidence(q)}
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
              label="Tekshirish va Bandni hisoblash"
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

/** #/learn/:id/reading — IELTS Academic Reading Lab with Evidence Locator and Uzbek trap explanations. */
export function ReadingScreen() {
  const [activeId, setActiveId] = useState(READING_PASSAGES[0].id);
  const passage = READING_PASSAGES.find(p => p.id === activeId) ?? READING_PASSAGES[0];
  const attempts = useAttempts();

  return (
    <main className="screen tab-screen ielts-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">IELTS Reading Lab</h1>
        <span className="muted">Matnni o‘qing, savollarni yeching va dalilni (Evidence Locator) tekshiring.</span>
      </header>

      <div className="ielts-passage-tabs" role="tablist" aria-label="Reading passages">
        {READING_PASSAGES.map(p => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === passage.id}
            className="ielts-pill"
            onClick={() => setActiveId(p.id)}
          >
            Passage {p.number} · {p.bandRange}
            <DoneMark attempt={attempts[attemptKey('reading', p.id)]} />
          </button>
        ))}
      </div>

      <PassageWorkspace key={passage.id} passage={passage} />
    </main>
  );
}
