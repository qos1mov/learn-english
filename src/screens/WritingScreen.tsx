import {useCallback, useEffect, useRef, useState} from 'react';
import {CheckIcon, LockClosedIcon} from '@heroicons/react/24/outline';
import {Button} from '@curialy/ui/Button';
import {Skeleton} from '@curialy/ui/Skeleton';
import {TextArea} from '@curialy/ui/TextArea';
import {WRITING_TASKS, tasksForStage, type GuidedPractice, type WritingTask} from '../content/writingTasks';
import {requestWritingFeedback, type FeedbackResult} from '../lib/aiClient';
import {
  MAX_SUBMIT_WORDS,
  MIN_SUBMIT_WORDS,
  WRITING_STAGES,
  addWritingVersion,
  applyTaskOutcome,
  canSubmit,
  compareToPrevious,
  countWords,
  emptyWriting,
  formatClock,
  latestFor,
  recordWritingMistakes,
  remainingSec,
  topMistakes,
  versionsFor,
  type WritingFeedback,
  type WritingKind,
  type WritingStage,
  type WritingState,
  type WritingSubmission,
  type WritingVersion,
} from '../lib/writing';
import {
  STAGE_META,
  checkWritingOffline,
  hintLevelForStage,
  isStageUnlocked,
  isTaskAccessible,
  stageProgress,
  type OfflineCheckResult,
} from '../lib/writingCheck';
import {newId} from '../state/model';
import {useProgress} from '../state/ProgressContext';
import {useLearner} from './learnerContext';
import '../theme/writing.css';

type FeedbackError = Exclude<FeedbackResult, {ok: true}>;
type CriterionKey = keyof WritingFeedback['criteria'];

const CRITERIA: CriterionKey[] = ['taskResponse', 'coherence', 'lexical', 'grammar'];

function criterionName(key: CriterionKey, kind: WritingKind): string {
  switch (key) {
    case 'taskResponse':
      return kind === 'task1' ? 'Task Achievement' : 'Task Response';
    case 'coherence':
      return 'Coherence and Cohesion';
    case 'lexical':
      return 'Lexical Resource';
    case 'grammar':
      return 'Grammatical Range and Accuracy';
  }
}

const band = (n: number) => n.toFixed(1);
const signed = (n: number) => (n > 0 ? `+${band(n)}` : n < 0 ? `−${band(-n)}` : 'no change');

/** The text the server receives: the prompt, plus the table for Task 1 (the model cannot see the screen). */
function promptForServer(task: WritingTask): string {
  if (!task.table) return task.prompt;
  const rows = task.table.rows.map(r => r.join(' | ')).join('\n');
  return `${task.prompt}\n\n${task.table.caption}\n${task.table.columns.join(' | ')}\n${rows}`;
}

function resetTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'ertaga' : new Intl.DateTimeFormat('uz-Latn-UZ', {weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false}).format(d);
}

function normalizeAnswer(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ');
}

function ErrorNote({error, onRetry}: {error: FeedbackError; onRetry: () => void}) {
  let title: string;
  let body: string;
  let retry = false;
  switch (error.error) {
    case 'demo':
      title = 'Demo rejimida AI baholash mavjud emas';
      body = 'Qoralamangiz shu qurilmada saqlangan. Fikr-mulohaza olish uchun ilovaga kiring.';
      break;
    case 'unauthorized':
      title = 'Qaytadan kirishingiz kerak';
      body = 'Sessiya muddati tugagan. Qaytadan kiring. Qoralamangiz saqlangan.';
      break;
    case 'not_configured':
      title = 'AI baholash hali sozlanmagan';
      body = 'Hozircha oflayn tekshirishdan foydalaning. Qoralamangiz saqlangan.';
      break;
    case 'rate_limited':
      title = 'Bugungi limit tugadi';
      body = `${error.limit ? `Bugun ${error.limit} ta so‘rovdan foydalandingiz.` : 'Bugungi barcha so‘rovlardan foydalandingiz.'} ${resetTime(error.resetsAt)} dan keyin yana so‘rashingiz mumkin. Qoralamangiz saqlangan.`;
      break;
    case 'invalid_input':
      title = 'Bu matnni tekshirib bo‘lmaydi';
      body = `Matn ${MIN_SUBMIT_WORDS}–${MAX_SUBMIT_WORDS} so‘zdan iborat bo‘lishi kerak.`;
      break;
    case 'invalid_response':
      title = 'Fikr-mulohazani tekshirib bo‘lmadi';
      body = 'AI javobini tasdiqlab bo‘lmadi, shuning uchun hech narsa ko‘rsatilmadi. Qayta urinib ko‘ring.';
      retry = true;
      break;
    case 'unavailable':
      title = 'AI xizmati hozir ishlamayapti';
      body = 'Oflayn tekshirishdan foydalanishingiz mumkin. Qoralamangiz saqlangan.';
      retry = true;
      break;
    case 'timeout':
      title = 'Javob juda uzoq kutildi';
      body = 'Qayta urinib ko‘ring. Qoralamangiz saqlangan.';
      retry = true;
      break;
    default:
      title = 'Fikr-mulohaza xizmatiga ulanib bo‘lmadi';
      body = 'Internet aloqasini tekshirib, qayta urinib ko‘ring. Qoralamangiz saqlangan.';
      retry = true;
  }
  return (
    <div className="writing-note" role="alert">
      <p className="writing-note-title">{title}</p>
      <p>{body}</p>
      {retry ? <Button label="Qayta urinish" variant="secondary" size="lg" onClick={onRetry} /> : null}
    </div>
  );
}

function FeedbackPanel({sub, delta, onRevise}: {sub: WritingSubmission; delta: ReturnType<typeof compareToPrevious>; onRevise: () => void}) {
  const f = sub.feedback;
  return (
    <section className="feedback" aria-labelledby="feedback-title">
      <h2 className="section-title" id="feedback-title">
        Feedback
      </h2>
      <p className="feedback-estimate">
        <strong>Taxminiy baho — rasmiy IELTS bali emas.</strong> Estimate, not an official IELTS score.
      </p>
      <p className="feedback-overall">
        Overall estimate <span className="criterion-band">{band(f.overall)}</span>
        {delta ? <span className="muted"> ({signed(delta.overall)} since your last version)</span> : null}
      </p>
      {CRITERIA.map(key => {
        const c = f.criteria[key];
        return (
          <div className="criterion" key={key}>
            <div className="criterion-head">
              <h3 className="criterion-name">{criterionName(key, sub.kind)}</h3>
              <span className="criterion-band">
                {band(c.band)}
                {delta ? <span className="muted criterion-delta"> {signed(delta[key])}</span> : null}
              </span>
            </div>
            <p>{c.summary}</p>
            {c.summaryUz ? (
              <p className="muted" lang="uz">
                {c.summaryUz}
              </p>
            ) : null}
            {c.issues.length > 0 ? (
              <ul className="issue-list">
                {c.issues.map((i, n) => (
                  <li className="issue" key={n}>
                    <q>{i.quote}</q>
                    <span>
                      <strong>Problem:</strong> {i.problem}
                    </span>
                    <span>
                      <strong>Fix:</strong> {i.fix}
                    </span>
                    {i.band9Rewrite ? (
                      <span>
                        <strong>Band 9.0 versiyasi:</strong> {i.band9Rewrite}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
      {f.nextSteps.length > 0 ? (
        <div className="criterion">
          <h3 className="criterion-name">Next steps</h3>
          <ul className="next-steps">
            {f.nextSteps.map((s, n) => (
              <li key={n}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="muted">
        {sub.words} words · checked by {f.model}
      </p>
      <Button label="Revise this essay" variant="secondary" size="lg" onClick={onRevise} />
    </section>
  );
}

function OfflineFeedbackPanel({result}: {result: OfflineCheckResult}) {
  return (
    <section
      className={`offline-result ${result.passed ? 'is-pass' : 'is-needs-work'}`}
      aria-live="polite"
      data-testid="offline-feedback"
    >
      <div className="offline-result-head">
        <strong>{result.passed ? "Oflayn tekshiruvdan o'tdi!" : 'Yana biroz tuzatish kerak'}</strong>
        <span className="muted">
          {result.words} so‘z · {result.sentences} gap
        </span>
      </div>
      {result.issues.length > 0 ? (
        <ul className="offline-issue-list">
          {result.issues.map((issue, idx) => (
            <li key={`${issue.code}-${idx}`} className={`offline-issue is-${issue.severity}`}>
              <strong>{issue.labelUz}:</strong> {issue.detailUz}
              {issue.example ? <span className="muted"> (“{issue.example}”)</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>Asosiy qoidalar (bosh harf, tinish belgilari, so‘z soni va kerakli so‘zlar) joyida.</p>
      )}
      <p className="offline-limitation muted" lang="uz">
        {result.cannotCheckUz}
      </p>
    </section>
  );
}

function GuidedPracticeBox({guided}: {guided: GuidedPractice}) {
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [gapAnswers, setGapAnswers] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'ok' | 'try'>('idle');

  if (guided.type === 'word-order') {
    const built = pickedIndices.map(i => guided.tokens[i]).join(' ');
    const checkOrder = () => {
      const normBuilt = normalizeAnswer(built);
      const valid = [guided.answer, ...(guided.alternatives ?? [])].some(a => normalizeAnswer(a) === normBuilt);
      setStatus(valid ? 'ok' : 'try');
    };
    return (
      <div className="guided-box" data-testid="guided-practice">
        <p className="guided-instruction" lang="uz">
          {guided.instructionUz}
        </p>
        <div className="guided-built" aria-live="polite">
          {pickedIndices.length === 0 ? (
            <span className="muted">So‘zlarni pastdan tanlang…</span>
          ) : (
            pickedIndices.map((idx, pos) => (
              <button
                key={`${idx}-${pos}`}
                type="button"
                className="guided-chip is-selected"
                onClick={() => {
                  setPickedIndices(prev => prev.filter((_, p) => p !== pos));
                  setStatus('idle');
                }}
              >
                {guided.tokens[idx]}
              </button>
            ))
          )}
        </div>
        <div className="guided-bank">
          {guided.tokens.map((tok, idx) => {
            const used = pickedIndices.includes(idx);
            return (
              <button
                key={`${tok}-${idx}`}
                type="button"
                className="guided-chip"
                disabled={used}
                onClick={() => {
                  setPickedIndices(prev => [...prev, idx]);
                  setStatus('idle');
                }}
              >
                {tok}
              </button>
            );
          })}
        </div>
        <div className="guided-actions">
          <Button label="Mashqni tekshirish" variant="secondary" size="md" onClick={checkOrder} isDisabled={pickedIndices.length === 0} />
          <Button
            label="Tozalash"
            variant="ghost"
            size="md"
            onClick={() => {
              setPickedIndices([]);
              setStatus('idle');
            }}
          />
          {status === 'ok' ? <span className="guided-ok">To‘g‘ri! Endi o‘z gapingizni yozing.</span> : null}
          {status === 'try' ? <span className="guided-try">Tartibni yana bir bor tekshirib ko‘ring.</span> : null}
        </div>
      </div>
    );
  }

  const parts = guided.template.split('___');
  const blankCount = parts.length - 1;
  const fillBlank = (choice: string) => {
    const nextIdx = gapAnswers.length;
    if (nextIdx >= blankCount) return;
    setGapAnswers(prev => [...prev, choice]);
    setStatus('idle');
  };
  const checkGaps = () => {
    const ok = guided.answers.every((allowed, idx) => {
      const given = gapAnswers[idx] ?? '';
      return allowed.some(a => normalizeAnswer(a) === normalizeAnswer(given));
    });
    setStatus(ok ? 'ok' : 'try');
  };

  return (
    <div className="guided-box" data-testid="guided-practice">
      <p className="guided-instruction" lang="uz">
        {guided.instructionUz}
      </p>
      <p className="guided-template">
        {parts.map((part, idx) => (
          <span key={idx}>
            {part}
            {idx < blankCount ? (
              <span className={`guided-blank ${gapAnswers[idx] ? 'is-filled' : ''}`}>{gapAnswers[idx] ?? '___'}</span>
            ) : null}
          </span>
        ))}
      </p>
      <div className="guided-bank">
        {guided.choices.map((choice, idx) => (
          <button
            key={`${choice}-${idx}`}
            type="button"
            className="guided-chip"
            disabled={gapAnswers.length >= blankCount}
            onClick={() => fillBlank(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
      <div className="guided-actions">
        <Button label="Mashqni tekshirish" variant="secondary" size="md" onClick={checkGaps} isDisabled={gapAnswers.length < blankCount} />
        <Button
          label="Tozalash"
          variant="ghost"
          size="md"
          onClick={() => {
            setGapAnswers([]);
            setStatus('idle');
          }}
        />
        {status === 'ok' ? <span className="guided-ok">Barakalla! Endi erkin yozishga o‘ting.</span> : null}
        {status === 'try' ? <span className="guided-try">Qayta urinib ko‘ring.</span> : null}
      </div>
    </div>
  );
}

function VersionComparePanel({versions}: {versions: WritingVersion[]}) {
  const [open, setOpen] = useState(false);
  if (versions.length < 2) return null;
  const oldVer = versions[versions.length - 2];
  const newVer = versions[versions.length - 1];
  const wordDiff = newVer.words - oldVer.words;

  return (
    <section className="version-compare" aria-label="Versiyalarni solishtirish">
      <Button
        label={open ? 'Solishtirishni yopish' : `Versiyalarni solishtirish (${versions.length})`}
        variant="secondary"
        size="md"
        onClick={() => setOpen(v => !v)}
      />
      {open ? (
        <div className="version-grid" data-testid="version-compare-grid">
          <article className="version-card">
            <header className="version-card-head">
              <strong>Oldingi versiya</strong>
              <span className="muted">
                {oldVer.words} so‘z · {oldVer.source === 'ai' ? 'AI' : 'Oflayn'}
              </span>
            </header>
            <p className="version-text">{oldVer.text}</p>
          </article>
          <article className="version-card">
            <header className="version-card-head">
              <strong>Yangi versiya</strong>
              <span className="muted">
                {newVer.words} so‘z ({wordDiff >= 0 ? `+${wordDiff}` : wordDiff}) · {newVer.source === 'ai' ? 'AI' : 'Oflayn'}
              </span>
            </header>
            <p className="version-text">{newVer.text}</p>
          </article>
        </div>
      ) : null}
    </section>
  );
}

function TaskPrompt({task, writing}: {task: WritingTask; writing: WritingState}) {
  const [lessonTab, setLessonTab] = useState<'explain' | 'model' | 'practice'>('explain');
  const [showStarters, setShowStarters] = useState(false);
  const hintLevel = hintLevelForStage(writing, task.stage, WRITING_TASKS);
  const recurring = topMistakes(writing, 3);
  const visibleStarters =
    hintLevel === 'full' ? task.starters : hintLevel === 'light' ? task.starters.slice(0, 1) : showStarters ? task.starters : [];

  return (
    <section className="writing-prompt" aria-labelledby="prompt-title">
      <div className="prompt-head">
        <span className="stage-badge">{task.stage}</span>
        <h2 className="section-title" id="prompt-title">
          {task.title}
        </h2>
      </div>
      <p className="muted" lang="uz">
        {task.titleUz}
      </p>
      <p>{task.prompt}</p>
      {task.table ? (
        <div className="writing-table-wrap" role="region" aria-label={task.table.caption} tabIndex={0}>
          <table className="writing-table">
            <caption>{task.table.caption}</caption>
            <thead>
              <tr>
                {task.table.columns.map(c => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {task.table.rows.map(r => (
                <tr key={String(r[0])}>
                  {r.map((cell, n) =>
                    n === 0 ? (
                      <th key={n} scope="row">
                        {cell}
                      </th>
                    ) : (
                      <td key={n}>{cell}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="lesson-tabs" role="tablist" aria-label="Dars bosqichlari">
        <button
          type="button"
          role="tab"
          aria-selected={lessonTab === 'explain'}
          className={`lesson-tab ${lessonTab === 'explain' ? 'is-active' : ''}`}
          onClick={() => setLessonTab('explain')}
        >
          1. Tushuntirish
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={lessonTab === 'model'}
          className={`lesson-tab ${lessonTab === 'model' ? 'is-active' : ''}`}
          onClick={() => setLessonTab('model')}
        >
          2. Namuna
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={lessonTab === 'practice'}
          className={`lesson-tab ${lessonTab === 'practice' ? 'is-active' : ''}`}
          onClick={() => setLessonTab('practice')}
        >
          3. Mashq
        </button>
      </div>

      {lessonTab === 'explain' ? (
        <div className="lesson-panel" lang="uz">
          <p>{task.explanationUz}</p>
          <p className="muted">{task.tipUz}</p>
        </div>
      ) : null}

      {lessonTab === 'model' ? (
        <div className="lesson-panel">
          <p className="model-text">{task.modelAnswer.text}</p>
          <ul className="model-notes" lang="uz">
            {task.modelAnswer.notesUz.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {lessonTab === 'practice' ? (
        <div className="lesson-panel">
          <GuidedPracticeBox key={task.id} guided={task.guided} />
        </div>
      ) : null}

      {recurring.length > 0 ? (
        <div className="mistake-reminder" lang="uz" data-testid="mistake-reminder">
          <strong>Takroriy xatolaringiz (e’tibor bering):</strong>
          <ul>
            {recurring.map(m => (
              <li key={m.code}>
                {m.labelUz} ({m.count} marta)
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {task.starters.length > 0 ? (
        <div className="starters-box" lang="uz">
          {hintLevel === 'none' && !showStarters ? (
            <button type="button" className="starter-toggle" onClick={() => setShowStarters(true)}>
              Yordamchi boshlanishlarni ko‘rsatish
            </button>
          ) : (
            <>
              <p className="muted">
                {hintLevel === 'full'
                  ? 'Boshlash uchun tayanch iboralar:'
                  : hintLevel === 'light'
                    ? 'Qisqa tayanch (bosqichda o‘syapsiz):'
                    : 'Tayanch iboralar:'}
              </p>
              <ul className="starter-list">
                {visibleStarters.map((s, idx) => (
                  <li key={idx}>
                    <code>{s}</code>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}

/** One task's editor. Keyed by task id, so switching task starts from that task's saved draft. */
function Workspace({task, learnerId, writing}: {task: WritingTask; learnerId: string; writing: WritingState}) {
  const {saveWritingDraft, addWritingSubmission, updateWriting} = useProgress();
  const stored = writing.drafts[task.id];
  const [text, setText] = useState(stored?.text ?? '');
  const [elapsed, setElapsed] = useState(stored?.elapsedSec ?? 0);
  const [revisionOf, setRevisionOf] = useState<string | undefined>(stored?.revisionOf);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<FeedbackError | null>(null);
  const [offlineResult, setOfflineResult] = useState<OfflineCheckResult | null>(null);

  const dirty = useRef(false);
  const latest = useRef({text, elapsed, revisionOf});
  useEffect(() => {
    latest.current = {text, elapsed, revisionOf};
  }, [text, elapsed, revisionOf]);

  const save = useCallback(() => {
    dirty.current = false;
    const {text: t, elapsed: e, revisionOf: r} = latest.current;
    saveWritingDraft(learnerId, {taskId: task.id, kind: task.kind, text: t, elapsedSec: e, ...(r ? {revisionOf: r} : {}), updatedAt: new Date().toISOString()});
  }, [learnerId, task.id, task.kind, saveWritingDraft]);

  // Debounced draft save, 1 s after the last keystroke.
  useEffect(() => {
    if (!dirty.current) return;
    const id = setTimeout(save, 1000);
    return () => clearTimeout(id);
  }, [text, save]);

  // Leaving the screen or the task keeps the latest words.
  useEffect(
    () => () => {
      if (dirty.current) save();
    },
    [save],
  );

  const left = remainingSec(task.kind, elapsed);
  const ticking = task.hasTimer && running && left > 0;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  const words = countWords(text);
  const submittable = canSubmit(text) && !loading;
  const latestSub = latestFor(writing, task.id);
  const delta = latestSub ? compareToPrevious(writing, latestSub) : null;
  const taskVersions = versionsFor(writing, task.id);

  const toggleTimer = () => {
    if (running) {
      dirty.current = true;
      latest.current = {...latest.current, elapsed};
      save();
    }
    setRunning(r => !r);
  };

  const runOfflineCheck = () => {
    const res = checkWritingOffline(task, text);
    setOfflineResult(res);
    const now = new Date().toISOString();
    const errorMistakes = res.issues
      .filter(i => i.severity === 'error' && i.code !== 'empty')
      .map(i => ({code: i.code, labelUz: i.labelUz, example: i.example}));

    updateWriting(learnerId, prev => {
      let next = applyTaskOutcome(prev, task.id, res.passed, res.words, now);
      next = recordWritingMistakes(next, errorMistakes, now);
      if (text.trim()) {
        next = addWritingVersion(next, {
          id: newId(),
          taskId: task.id,
          text: text.trim(),
          words: res.words,
          savedAt: now,
          source: 'offline',
          passed: res.passed,
        });
      }
      return next;
    });
  };

  const submit = async () => {
    if (!canSubmit(text) || loading) return;
    setLoading(true);
    setError(null);
    setRunning(false);
    const slowTimer = setTimeout(() => setSlow(true), 200);
    const r = await requestWritingFeedback({task: task.kind, stage: task.stage, prompt: promptForServer(task), essay: text});
    clearTimeout(slowTimer);
    setSlow(false);
    setLoading(false);
    if (!r.ok) {
      setError(r);
      return;
    }
    dirty.current = false;
    const now = new Date().toISOString();
    addWritingSubmission(learnerId, {
      id: newId(),
      taskId: task.id,
      kind: task.kind,
      text,
      words,
      elapsedSec: elapsed,
      ...(revisionOf ? {revisionOf} : {}),
      submittedAt: now,
      feedback: r.feedback,
    });
    const passBand = STAGE_META[task.stage].aiPassBand ?? 5.5;
    const passedByAi = r.feedback.overall >= passBand;
    updateWriting(learnerId, prev => {
      let next = applyTaskOutcome(prev, task.id, passedByAi, words, now);
      next = addWritingVersion(next, {
        id: newId(),
        taskId: task.id,
        text: text.trim(),
        words,
        savedAt: now,
        source: 'ai',
        passed: passedByAi,
        overall: r.feedback.overall,
      });
      return next;
    });
    setText('');
    setElapsed(0);
    setRevisionOf(undefined);
  };

  const revise = (sub: WritingSubmission) => {
    dirty.current = true;
    setText(sub.text);
    setElapsed(0);
    setRevisionOf(sub.id);
  };

  const wordHint =
    words < task.minWords
      ? `kamida ${task.minWords} so‘z (${task.minWords - words} ta qoldi)`
      : words < task.targetWords
        ? `maqsad: ${task.targetWords}+ so‘z`
        : 'so‘z soni yetarli';

  return (
    <div className="writing-grid">
      <div className="writing-side">
        <TaskPrompt task={task} writing={writing} />
        {offlineResult ? <OfflineFeedbackPanel result={offlineResult} /> : null}
        {slow ? (
          <div className="feedback" aria-busy="true" aria-label="Loading feedback">
            <Skeleton height={28} width="60%" />
            <Skeleton height={64} index={1} />
            <Skeleton height={64} index={2} />
            <Skeleton height={64} index={3} />
          </div>
        ) : latestSub ? (
          <FeedbackPanel sub={latestSub} delta={delta} onRevise={() => revise(latestSub)} />
        ) : null}
      </div>

      <div className="writing-main">
        {revisionOf ? <p className="muted">Revising your last version. Submit to compare the new feedback with the old.</p> : null}
        <TextArea
          label="Your essay"
          description={
            task.hasTimer
              ? `${task.kind === 'task1' ? 'Task 1 · 20 minutes' : 'Task 2 · 40 minutes'} · at least ${task.targetWords} words`
              : `${task.stage} · ${task.minWords}–${task.maxWords} so‘z · taymersiz`
          }
          value={text}
          onChange={v => {
            dirty.current = true;
            setText(v);
          }}
          rows={task.stage === 'A1' ? 4 : task.stage === 'A2' || task.stage === 'B1' ? 8 : 16}
          size="lg"
          width="100%"
          htmlMaxLength={12_000}
          autoCapitalize="sentences"
          containerClassName="writing-editor"
        />
        {error ? <ErrorNote error={error} onRetry={() => void submit()} /> : null}
        <VersionComparePanel versions={taskVersions} />
        <div className="writing-bar">
          <p className="writing-stat" aria-live="polite">
            <span data-testid="word-count">{words}</span> {words === 1 ? 'word' : 'words'} <span className="muted">· {wordHint}</span>
          </p>
          {task.hasTimer ? (
            <>
              <p className="writing-stat" role="timer" aria-label={`Time left ${formatClock(left)}`}>
                {formatClock(left)}
                {left === 0 ? <span className="muted"> · time is up</span> : null}
              </p>
              <Button label={running ? 'Pause timer' : elapsed > 0 ? 'Resume timer' : 'Start timer'} variant="ghost" size="lg" onClick={toggleTimer} isDisabled={left === 0} />
            </>
          ) : null}
          <div className="writing-actions">
            <Button label="Oflayn tekshirish" variant="secondary" size="lg" isDisabled={words === 0} onClick={runOfflineCheck} />
            <span className="writing-submit">
              <Button label="Get feedback" variant="primary" size="lg" isLoading={loading} isDisabled={!submittable} onClick={() => void submit()} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** #/learn/:id/writing — Guided A1–C2 Writing Path & IELTS Academic practice. */
export function WritingScreen() {
  const {learner, track} = useLearner();
  const {get} = useProgress();
  const writing = get(learner.id, track.id).writing ?? emptyWriting();

  const [stage, setStage] = useState<WritingStage>('A1');
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Partial<Record<WritingStage, string>>>({});

  const stageTasks = tasksForStage(stage);
  const accessibleTasks = stageTasks.filter(t => isTaskAccessible(writing, t, WRITING_TASKS));
  const fallbackTask = accessibleTasks[0] ?? stageTasks[0];
  const task = stageTasks.find(t => t.id === selectedIds[stage]) ?? fallbackTask;

  const selectStage = (target: WritingStage) => {
    const unlocked = isStageUnlocked(writing, target, WRITING_TASKS);
    const hasSavedInStage = tasksForStage(target).some(t => isTaskAccessible(writing, t, WRITING_TASKS));
    if (!unlocked && !hasSavedInStage) {
      const idx = WRITING_STAGES.indexOf(target);
      const prev = WRITING_STAGES[idx - 1];
      setLockedNotice(`${target} bosqichini ochish uchun avval ${prev} bosqichidagi barcha darslarni bajaring.`);
      return;
    }
    setLockedNotice(null);
    setStage(target);
  };

  return (
    <main className="screen tab-screen writing-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">IELTS Writing</h1>
        <span className="muted">A1 dan Band 9 gacha bosqichma-bosqich yozish yo‘li.</span>
      </header>

      <nav className="stage-strip" aria-label="Yozish bosqichlari (A1–C2)">
        {WRITING_STAGES.map(s => {
          const unlocked = isStageUnlocked(writing, s, WRITING_TASKS);
          const hasSaved = tasksForStage(s).some(t => isTaskAccessible(writing, t, WRITING_TASKS));
          const prog = stageProgress(writing, s, WRITING_TASKS);
          const active = stage === s;
          return (
            <button
              key={s}
              type="button"
              className={`stage-pill ${active ? 'is-active' : ''} ${!unlocked && !hasSaved ? 'is-locked' : ''} ${prog.complete ? 'is-complete' : ''}`}
              aria-pressed={active}
              onClick={() => selectStage(s)}
            >
              <span className="stage-pill-code">
                {s} {!unlocked && !hasSaved ? <LockClosedIcon role="img" aria-label="Qulflangan" width={16} height={16} /> : prog.complete ? <CheckIcon role="img" aria-label="Bajarildi" width={16} height={16} /> : null}
              </span>
              <span className="stage-pill-count">
                {prog.passed}/{prog.total}
              </span>
            </button>
          );
        })}
      </nav>

      {lockedNotice ? (
        <p className="writing-note" role="status" lang="uz">
          {lockedNotice}
        </p>
      ) : null}

      <div className="stage-summary" lang="uz">
        <strong>{STAGE_META[stage].label}:</strong> {STAGE_META[stage].descriptionUz}
      </div>

      <div className="task-strip" role="tablist" aria-label={`${stage} darslari`}>
        {stageTasks.map((t, idx) => {
          const accessible = isTaskAccessible(writing, t, WRITING_TASKS);
          const passed = writing.completedTasks?.[t.id]?.passed;
          const hasDraft = Boolean(writing.drafts[t.id]?.text);
          const isCurrent = t.id === task.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              disabled={!accessible}
              className={`task-pill ${isCurrent ? 'is-active' : ''} ${passed ? 'is-passed' : ''}`}
              onClick={() => setSelectedIds(prev => ({...prev, [stage]: t.id}))}
            >
              <span>
                {idx + 1}. {t.titleUz}
              </span>
              {passed ? <CheckIcon role="img" aria-label="Bajarildi" width={16} height={16} /> : hasDraft ? <span className="muted">· qoralama</span> : null}
            </button>
          );
        })}
      </div>

      <Workspace key={task.id} task={task} learnerId={learner.id} writing={writing} />
    </main>
  );
}
