import {useEffect, useState, type CSSProperties} from 'react';
import {Link} from 'react-router';
import {Button} from '@curialy/ui/Button';
import {ProgressBar} from '@curialy/ui/ProgressBar';
import {
  LEVEL_IDS,
  loadLevelContent,
  type LevelContent,
  type LevelId,
  type LevelListeningTask,
  type LevelReadingTask,
  type LevelSpeakingTask,
} from '../content/levelSchema';
import {gradeLevelExam, type LevelExamResult} from '../lib/mastery';
import type {LevelPronunciationDrill} from '../content/levelSchema';
import {useLearner} from './learnerContext';
import {PlayButton} from '../components/PlayButton';
import {isAudioAvailable} from '../lib/speech';
import {recordEvidence} from '../lib/evidence';
import {countWords} from '../lib/speaking';
import {useMic} from '../lib/useMic';
import {SPEAKING_MIN_WORDS} from '../lib/speaking';
import {CheckpointPanel} from '../components/CheckpointPanel';
import {attemptKey} from '../lib/attempts';
import {DoneBefore, DoneMark, useAttempt, useAttempts, useRecordAttempt} from '../components/DoneBefore';
import '../theme/ielts.css';

type SectionTab = 'syllabus' | 'reading' | 'listening' | 'speaking' | 'pronunciation' | 'writing' | 'checks' | 'exam';

const TAB_LABELS: {id: SectionTab; label: string}[] = [
  {id: 'syllabus', label: 'Dastur'},
  {id: 'reading', label: 'Reading'},
  {id: 'listening', label: 'Listening'},
  {id: 'speaking', label: 'Speaking'},
  {id: 'pronunciation', label: 'Talaffuz'},
  {id: 'writing', label: 'Writing'},
  {id: 'checks', label: 'Tekshiruvlar'},
  {id: 'exam', label: '80% Imtihon'},
];

const cardStyle: CSSProperties = {
  background: 'var(--paper)',
  border: '1px solid var(--line)',
  borderRadius: 'var(--radius-card, 20px)',
  padding: 'var(--space-4, 16px)',
  boxShadow: 'var(--ring)',
  display: 'grid',
  gap: 'var(--space-3, 12px)',
};

const subCardStyle: CSSProperties = {
  background: 'var(--page)',
  border: '1px solid var(--line)',
  borderRadius: 14,
  padding: '12px 14px',
  display: 'grid',
  gap: 8,
};

function ReadingPracticeCard({task}: {task: LevelReadingTask}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const key = attemptKey('exam-reading', task.id);
  const attempt = useAttempt(key);
  const recordAttempt = useRecordAttempt();
  const check = () => {
    setChecked(true);
    if (task.questions.some(q => (answers[q.id] ?? '').trim() !== '')) {
      const score = task.questions.filter(q => (answers[q.id] ?? '').trim().toLowerCase() === q.answer.trim().toLowerCase()).length;
      recordAttempt(key, {score, total: task.questions.length});
    }
  };

  return (
    <article style={cardStyle}>
      <h3 style={{margin: 0, fontSize: '1.05rem'}}>{task.title}</h3>
      <DoneBefore attempt={attempt} />
      <div style={{display: 'grid', gap: 8}}>
        {task.paragraphs.map(p => (
          <p key={p.id} style={{margin: 0, lineHeight: 1.55}}>
            <strong>[{p.id}]</strong> {p.text}
          </p>
        ))}
      </div>
      <div style={{display: 'grid', gap: 12}}>
        {task.questions.map((q, idx) => {
          const val = answers[q.id] ?? '';
          const isCorrect = val.trim().toLowerCase() === q.answer.trim().toLowerCase();
          return (
            <div key={q.id} style={subCardStyle}>
              <p style={{margin: 0, fontWeight: 600}}>
                {idx + 1}. {q.prompt}
              </p>
              {q.options && q.options.length > 0 ? (
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
                  {q.options.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      className="ielts-pill"
                      aria-pressed={val === opt}
                      onClick={() => setAnswers(prev => ({...prev, [q.id]: opt}))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={val}
                  placeholder="Javobni yozing..."
                  onChange={e => setAnswers(prev => ({...prev, [q.id]: e.target.value}))}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--line)',
                    fontSize: '0.95rem',
                  }}
                />
              )}
              {checked ? (
                <div style={{fontSize: '0.88rem', display: 'grid', gap: 4}}>
                  <strong style={{color: isCorrect ? 'var(--ok)' : 'var(--bad)'}}>
                    {isCorrect ? "To'g'ri!" : `Noto'g'ri — To'g'ri javob: ${q.answer}`}
                  </strong>
                  <span className="muted">
                    Dalil [{q.evidenceParagraphId}]: “{q.evidenceQuote}”
                  </span>
                  <span>{q.explanationUz}</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div>
        <Button
          label={checked ? 'Qayta tekshirish' : 'Javoblarni tekshirish'}
          variant="secondary"
          size="md"
          onClick={check}
        />
      </div>
    </article>
  );
}

function PronunciationDrillCard({drill}: {drill: LevelPronunciationDrill}) {
  const [choice, setChoice] = useState<string | null>(null);
  const correct = choice === drill.check.answer;
  const key = attemptKey('exam-pron', drill.id);
  const attempt = useAttempt(key);
  const recordAttempt = useRecordAttempt();
  const choose = (opt: string) => {
    // One record per try: the first pick counts, changing the answer afterwards doesn't add more.
    if (choice === null) recordAttempt(key, {score: opt === drill.check.answer ? 1 : 0, total: 1});
    setChoice(opt);
  };
  return (
    <article style={cardStyle}>
      <h3 style={{margin: 0, fontSize: '1.05rem'}} lang="en">{drill.title}</h3>
      <DoneBefore attempt={attempt} />
      <p style={{margin: 0, lineHeight: 1.6}}>{drill.explanationUz}</p>
      <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}} role="group" aria-label="Tinglab takrorlang">
        {drill.items.map(item => (
          <span key={item} style={{display: 'inline-flex', alignItems: 'center', gap: 6}}>
            <PlayButton text={item} rate={1} label={`${item} - eshitish`} size="sm" />
            <span lang="en">{item}</span>
          </span>
        ))}
      </div>
      <div style={subCardStyle}>
        <p style={{margin: 0, fontWeight: 600}}>{drill.check.prompt}</p>
        <PlayButton text={drill.check.audioText} rate={1} label="Savolni eshitish" size="sm" />
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}} role="group" aria-label="Javob variantlari">
          {drill.check.options.map(opt => (
            <button key={opt} type="button" className="ielts-pill" aria-pressed={choice === opt} onClick={() => choose(opt)} lang="en">
              {opt}
            </button>
          ))}
        </div>
        {choice !== null ? (
          <p style={{margin: 0}} aria-live="polite">
            <strong>{correct ? 'To‘g‘ri' : 'Qayta urinib ko‘ring'}</strong>
            {correct ? <> &mdash; {drill.check.explanationUz}</> : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function ListeningPracticeCard({task}: {task: LevelListeningTask}) {
  const [showTranscript, setShowTranscript] = useState(false);
  // Listen first; the transcript opens after checking (or at once when the device has no audio).
  const audioOk = isAudioAvailable();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const key = attemptKey('exam-listening', task.id);
  const attempt = useAttempt(key);
  const recordAttempt = useRecordAttempt();
  const checkAnswers = () => {
    setChecked(true);
    if (task.questions.some(q => (answers[q.id] ?? '').trim() !== '')) {
      const score = task.questions.filter(q => (answers[q.id] ?? '').trim().toLowerCase() === q.answer.trim().toLowerCase()).length;
      recordAttempt(key, {score, total: task.questions.length});
    }
    // Guided Day proof: every question answered, then checked.
    if (ctx && task.questions.every(q => (answers[q.id] ?? '').trim() !== '')) {
      recordEvidence(ctx.learner.id, ctx.today, 'listening', task.id, 1);
    }
  };

  return (
    <article style={cardStyle}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        <h3 style={{margin: 0, fontSize: '1.05rem'}}>{task.title}</h3>
        {checked || !audioOk ? (
          <Button
            label={showTranscript ? 'Matnni yashirish' : "Matnni ko'rsatish"}
            variant="ghost"
            size="sm"
            onClick={() => setShowTranscript(s => !s)}
          />
        ) : null}
      </div>
      <DoneBefore attempt={attempt} />
      <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}} role="group" aria-label="Dialogni tinglash">
        {task.transcript.map((line, i) => (
          <PlayButton key={i} text={line.text} rate={1} label={`${i + 1}-qator tinglash (${line.speaker})`} size="sm" />
        ))}
      </div>
      {!checked && audioOk ? (
        <p style={{margin: 0, fontSize: '0.9rem'}}>Avval tinglang va javob bering. Matn javoblarni tekshirgandan keyin ochiladi.</p>
      ) : null}
      {showTranscript ? (
        <div style={subCardStyle}>
          {task.transcript.map((line, i) => (
            <p key={i} style={{margin: 0, fontSize: '0.92rem', lineHeight: 1.5}}>
              <strong>{line.speaker}:</strong> <span lang="en">{line.text}</span>
            </p>
          ))}
        </div>
      ) : null}
      <div style={{display: 'grid', gap: 12}}>
        {task.questions.map((q, idx) => {
          const val = answers[q.id] ?? '';
          const isCorrect = val.trim().toLowerCase() === q.answer.trim().toLowerCase();
          return (
            <div key={q.id} style={subCardStyle}>
              <p style={{margin: 0, fontWeight: 600}}>
                {idx + 1}. {q.prompt}
              </p>
              {q.options && q.options.length > 0 ? (
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
                  {q.options.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      className="ielts-pill"
                      aria-pressed={val === opt}
                      onClick={() => setAnswers(prev => ({...prev, [q.id]: opt}))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={val}
                  placeholder="Javobni yozing..."
                  onChange={e => setAnswers(prev => ({...prev, [q.id]: e.target.value}))}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--line)',
                    fontSize: '0.95rem',
                  }}
                />
              )}
              {checked ? (
                <div style={{fontSize: '0.88rem', display: 'grid', gap: 4}}>
                  <strong style={{color: isCorrect ? 'var(--ok)' : 'var(--bad)'}}>
                    {isCorrect ? "To'g'ri!" : `Noto'g'ri — To'g'ri javob: ${q.answer}`}
                  </strong>
                  <span>{q.explanationUz}</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div>
        <Button
          label={checked ? 'Qayta tekshirish' : 'Javoblarni tekshirish'}
          variant="secondary"
          size="md"
          onClick={checkAnswers}
        />
      </div>
    </article>
  );
}


function SpeakingPracticeCard({task}: {task: LevelSpeakingTask}) {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const [text, setText] = useState('');
  const words = countWords(text);
  const mic = useMic(chunk => {
    setText(prev => (prev ? prev + ' ' + chunk : chunk).slice(0, 2000));
  });

  const key = attemptKey('exam-speaking', task.id);
  const attempt = useAttempt(key);
  const recordAttempt = useRecordAttempt();
  const handleRecordEvidence = () => {
    if (ctx && words >= SPEAKING_MIN_WORDS) {
      recordEvidence(ctx.learner.id, ctx.today, 'speaking', task.id, words);
      recordAttempt(key, {score: words, total: 0});
    }
  };

  return (
    <article style={cardStyle}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        <span className="ielts-badge">Part {task.part}</span>
        <span className="muted" style={{fontSize: '0.85rem'}}>{words} so'z</span>
      </div>
      <h3 style={{margin: 0, fontSize: '1.05rem'}}>{task.prompt}</h3>
      <DoneBefore attempt={attempt} unit="so‘z" />
      {task.bullets && task.bullets.length > 0 ? (
        <ul style={{margin: 0, paddingLeft: 18}}>
          {task.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      ) : null}
      <p className="muted" style={{margin: 0, fontSize: '0.9rem'}}>
        <strong>Maslahat:</strong> {task.tipUz}
      </p>
      <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
        {mic.supported ? (
          <Button
            label={mic.listening ? "To‘xtatish" : "Mikrofon bilan gapirish"}
            variant={mic.listening ? 'primary' : 'secondary'}
            size="md"
            onClick={() => (mic.listening ? mic.stop() : mic.start())}
          />
        ) : (
          <p className="muted" style={{margin: 0, fontSize: '0.85rem'}}>Mikrofon bu brauzerda ishlamaydi — javobni yozing.</p>
        )}
      </div>
      <textarea
        rows={4}
        value={text}
        placeholder="Javobingizni yozing yoki mikrofon orqali aytib yozing... (kamida 15 so'z)"
        onChange={e => setText(e.target.value)}
        style={{
          width: '100%',
          padding: 12,
          borderRadius: 12,
          border: '1px solid var(--line)',
          fontSize: '0.95rem',
          fontFamily: 'inherit',
        }}
      />
      <div>
        <Button
          label={words >= SPEAKING_MIN_WORDS ? 'Bajarildi deb belgilash' : `Yana ${SPEAKING_MIN_WORDS - words} so'z kerak`}
          variant={words >= SPEAKING_MIN_WORDS ? 'primary' : 'ghost'}
          size="md"
          isDisabled={words < SPEAKING_MIN_WORDS}
          onClick={handleRecordEvidence}
        />
      </div>
      <details>
        <summary style={{cursor: 'pointer', fontWeight: 600}}>Namuna javob</summary>
        <div style={subCardStyle}>
          <p style={{margin: 0, lineHeight: 1.55}}>{task.sampleAnswer}</p>
        </div>
      </details>
    </article>
  );
}

/**
 * #/learn/:learnerId/exam — Lazy-loaded CEFR A1-C2 syllabus, skill tasks, and 80% Level Exam.
 */
export function LevelExamScreen() {
  const {learner} = useLearner();
  const base = `/learn/${learner.id}`;

  const [level, setLevel] = useState<LevelId>('a1');
  const [tab, setTab] = useState<SectionTab>('syllabus');
  const [content, setContent] = useState<LevelContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examResult, setExamResult] = useState<LevelExamResult | null>(null);
  const [writingDrafts, setWritingDrafts] = useState<Record<string, string>>({});
  
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setExamAnswers({});
    setExamResult(null);

    loadLevelContent(level)
      .then(data => {
        if (!cancelled) {
          setContent(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Daraja ma'lumotlarini yuklashda xatolik yuz berdi.");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [level]);

  const examAttempt = useAttempt(attemptKey('exam', level));
  const attempts = useAttempts();
  const recordAttempt = useRecordAttempt();
  const handleSubmitExam = () => {
    if (!content) return;
    const r = gradeLevelExam(content.exam, examAnswers);
    setExamResult(r);
    if (Object.keys(examAnswers).length > 0) recordAttempt(attemptKey('exam', level), {score: r.correctCount, total: r.totalCount});
  };

  const handleResetExam = () => {
    setExamAnswers({});
    setExamResult(null);
  };

  return (
    <main className="screen tab-screen ielts-screen" id="main">
      <header className="learner-top">
        <div className="screen-head">
          <div>
            <p className="muted" style={{margin: 0, fontSize: '0.88rem'}}>
              CEFR A1 – C2 · O'quv dasturi va 80% Daraja Imtihoni
            </p>
            <h1 className="screen-title" style={{margin: '4px 0 0'}}>
              Daraja imtihoni ({level.toUpperCase()})
            </h1>
          </div>
          <Link className="ielts-hub-placement" to={base} viewTransition>
            ← Bosh sahifa
          </Link>
        </div>

        <div className="ielts-passage-tabs" role="group" aria-label="CEFR darajasini tanlang">
          {LEVEL_IDS.map(id => (
            <button
              key={id}
              type="button"
              className="ielts-pill"
              aria-pressed={level === id}
              onClick={() => setLevel(id)}
            >
              {id.toUpperCase()}
              <DoneMark attempt={attempts[attemptKey('exam', id)]} />
            </button>
          ))}
        </div>

        <div className="ielts-passage-tabs" role="tablist" aria-label="Bo'limlar">
          {TAB_LABELS.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              className="ielts-pill"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <section style={cardStyle} aria-busy="true">
          <p className="muted" style={{margin: 0}}>
            {level.toUpperCase()} darajasi yuklanmoqda…
          </p>
        </section>
      ) : error || !content ? (
        <section style={cardStyle}>
          <p style={{margin: 0, color: 'var(--bad)'}}>{error ?? "Ma'lumot topilmadi."}</p>
        </section>
      ) : (
        <>
          {tab === 'syllabus' ? (
            <section style={cardStyle} aria-label="Daraja dasturi">
              <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
                <h2 style={{margin: 0, fontSize: '1.15rem'}}>{content.level} O'quv dasturi</h2>
                <span className="ielts-badge">O'tish bali: {content.exam.passMark}%</span>
              </div>
              {content.syllabus.summaryUz ? (
                <p style={{margin: 0, lineHeight: 1.55}}>{content.syllabus.summaryUz}</p>
              ) : null}
              <div style={{display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))'}}>
                <div style={subCardStyle}>
                  <h3 style={{margin: 0, fontSize: '0.98rem'}}>Grammatika mavzulari</h3>
                  <ul style={{margin: 0, paddingLeft: 18, display: 'grid', gap: 4}}>
                    {content.syllabus.grammar.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
                <div style={subCardStyle}>
                  <h3 style={{margin: 0, fontSize: '0.98rem'}}>Lug'at mavzulari</h3>
                  <ul style={{margin: 0, paddingLeft: 18, display: 'grid', gap: 4}}>
                    {content.syllabus.vocabularyTopics.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div>
                <Button label="80% Imtihonni boshlash →" variant="primary" size="lg" onClick={() => setTab('exam')} />
              </div>
            </section>
          ) : null}

          {tab === 'reading' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Reading mashqlari">
              {content.reading.map(task => (
                <ReadingPracticeCard key={task.id} task={task} />
              ))}
            </section>
          ) : null}

          {tab === 'listening' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Listening mashqlari">
              {content.listening.map(task => (
                <ListeningPracticeCard key={task.id} task={task} />
              ))}
            </section>
          ) : null}

          {tab === 'speaking' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Speaking mashqlari">
              {content.speaking.map(task => (
                <SpeakingPracticeCard key={task.id} task={task} />
              ))}
            </section>
          ) : null}

          {tab === 'pronunciation' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Talaffuz mashqlari">
              {(content.pronunciation ?? []).length === 0 ? (
                <p className="muted">Bu darajada talaffuz mashqlari hali yo‘q.</p>
              ) : (
                (content.pronunciation ?? []).map(d => <PronunciationDrillCard key={d.id} drill={d} />)
              )}
            </section>
          ) : null}

          {tab === 'writing' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Writing mashqlari">
              {content.writing.map(task => {
                const text = writingDrafts[task.id] ?? '';
                const words = text.trim() ? text.trim().split(/\s+/).length : 0;
                return (
                  <article key={task.id} style={cardStyle}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                      <h3 style={{margin: 0, fontSize: '1.05rem'}}>{task.title}</h3>
                      <span className="ielts-badge">Kamida {task.minWords} so'z</span>
                    </div>
                    <p style={{margin: 0, lineHeight: 1.55}}>{task.prompt}</p>
                    <p className="muted" style={{margin: 0, fontSize: '0.9rem'}}>
                      <strong>Maslahat:</strong> {task.tipUz}
                    </p>
                    <div style={subCardStyle}>
                      <strong style={{fontSize: '0.9rem'}}>Tavsiya etilgan reja:</strong>
                      <ul style={{margin: 0, paddingLeft: 18}}>
                        {task.sampleOutlineUz.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                    <textarea
                      rows={5}
                      value={text}
                      placeholder="Bu yerga javobingizni yozing..."
                      onChange={e => setWritingDrafts(prev => ({...prev, [task.id]: e.target.value}))}
                      style={{
                        width: '100%',
                        padding: 12,
                        borderRadius: 12,
                        border: '1px solid var(--line)',
                        fontSize: '0.95rem',
                        fontFamily: 'inherit',
                      }}
                    />
                    <span className="muted" style={{fontSize: '0.85rem'}}>
                      So'zlar soni: {words} / {task.minWords}
                    </span>
                  </article>
                );
              })}
            </section>
          ) : null}

          {tab === 'checks' ? <CheckpointPanel checkpoints={content.checkpoints ?? []} /> : null}

          {tab === 'exam' ? (
            <section style={{display: 'grid', gap: 16}} aria-label="Daraja imtihoni">
              <DoneBefore attempt={examAttempt} />
              {examResult ? (
                <div style={cardStyle} role="status">
                  <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                    <h2 style={{margin: 0, fontSize: '1.2rem'}}>
                      Natija: {examResult.scorePercent}% ({examResult.correctCount} / {examResult.totalCount})
                    </h2>
                    <span
                      className="ielts-badge"
                      style={{
                        background: examResult.passed ? 'var(--ok-tint)' : 'var(--bad-tint)',
                        color: examResult.passed ? 'var(--ok-text)' : 'var(--bad-text)',
                        borderColor: examResult.passed ? 'var(--ok-border)' : 'var(--bad-border)',
                      }}
                    >
                      {examResult.passed ? `O'tdi (≥ ${content.exam.passMark}%)` : `O'tmadi (< ${content.exam.passMark}%)`}
                    </span>
                  </div>
                  <ProgressBar
                    label="Imtihon natijasi"
                    value={examResult.scorePercent}
                    max={100}
                    variant={examResult.passed ? 'success' : 'accent'}
                    hasValueLabel
                    formatValueLabel={(v: number) => `${v}%`}
                  />
                  <p className="muted" style={{margin: 0}}>
                    {examResult.passed
                      ? `Tabriklaymiz! Siz ${content.level} darajasini muvaffaqiyatli topshirdingiz.`
                      : `Darajadan o'tish uchun kamida ${content.exam.passMark}% to'plash kerak. Quyidagi izohlarni ko'rib qayta urinib ko'ring.`}
                  </p>
                  <div>
                    <Button label="Qayta topshirish" variant="secondary" size="md" onClick={handleResetExam} />
                  </div>
                </div>
              ) : null}

              {content.exam.questions.map((q, idx) => {
                const chosen = examAnswers[q.id];
                const isAnswered = typeof chosen === 'number';
                const isCorrect = isAnswered && chosen === q.correctIndex;

                return (
                  <article key={q.id} style={cardStyle}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                      <span className="ielts-badge">{q.skill.toUpperCase()}</span>
                      <span className="muted" style={{fontSize: '0.85rem'}}>
                        {idx + 1} / {content.exam.questions.length}
                      </span>
                    </div>
                    <h3 style={{margin: 0, fontSize: '1.02rem'}}>{q.prompt}</h3>
                    <div style={{display: 'grid', gap: 8}}>
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        let borderColor = 'var(--line)';
                        let bg = 'var(--paper)';
                        if (examResult) {
                          if (optIdx === q.correctIndex) {
                            borderColor = 'var(--ok)';
                            bg = 'var(--ok-tint)';
                          } else if (selected && optIdx !== q.correctIndex) {
                            borderColor = 'var(--bad)';
                            bg = 'var(--bad-tint)';
                          }
                        } else if (selected) {
                          borderColor = 'var(--track-g1)';
                          bg = 'var(--track-g1-tint)';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={Boolean(examResult)}
                            onClick={() => setExamAnswers(prev => ({...prev, [q.id]: optIdx}))}
                            style={{
                              textAlign: 'left',
                              padding: '10px 14px',
                              borderRadius: 12,
                              border: `1.5px solid ${borderColor}`,
                              background: bg,
                              color: 'var(--ink)',
                              fontWeight: selected ? 700 : 500,
                              cursor: examResult ? 'default' : 'pointer',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {examResult ? (
                      <div style={subCardStyle}>
                        <strong style={{color: isCorrect ? 'var(--ok)' : 'var(--bad)', fontSize: '0.92rem'}}>
                          {isCorrect
                            ? "To'g'ri javob!"
                            : `Noto'g'ri — To'g'ri javob: "${q.options[q.correctIndex]}"`}
                        </strong>
                        <p style={{margin: 0, fontSize: '0.9rem', lineHeight: 1.5}}>
                          <strong>Izoh:</strong> {q.explanationUz}
                        </p>
                      </div>
                    ) : null}
                  </article>
                );
              })}

              {!examResult ? (
                <div>
                  <Button
                    label="Imtihonni yakunlash va tekshirish"
                    variant="primary"
                    size="lg"
                    width="100%"
                    onClick={handleSubmitExam}
                  />
                </div>
              ) : null}
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
