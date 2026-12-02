import {useCallback, useEffect, useRef, useState} from 'react';
import {Button} from '@curialy/ui/Button';
import {SegmentedControl, SegmentedControlItem} from '@curialy/ui/SegmentedControl';
import {Skeleton} from '@curialy/ui/Skeleton';
import {TextArea} from '@curialy/ui/TextArea';
import {WRITING_TASKS, type WritingTask} from '../content/writingTasks';
import {requestWritingFeedback, type FeedbackResult} from '../lib/aiClient';
import {
  DRAFT_MAX_CHARS,
  MAX_SUBMIT_WORDS,
  MIN_SUBMIT_WORDS,
  TARGET_WORDS,
  canSubmit,
  compareToPrevious,
  countWords,
  emptyWriting,
  formatClock,
  latestFor,
  remainingSec,
  type WritingFeedback,
  type WritingKind,
  type WritingState,
  type WritingSubmission,
} from '../lib/writing';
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
  return Number.isNaN(d.getTime()) ? 'tomorrow' : new Intl.DateTimeFormat(undefined, {weekday: 'short', hour: '2-digit', minute: '2-digit'}).format(d);
}

function ErrorNote({error, onRetry}: {error: FeedbackError; onRetry: () => void}) {
  let title: string;
  let body: string;
  let retry = false;
  switch (error.error) {
    case 'demo':
      title = 'AI feedback is not available in demo mode';
      body = 'Demo rejimida AI baholash mavjud emas. Your draft is saved on this device. Sign in on the live app to get feedback.';
      break;
    case 'unauthorized':
      title = 'Please sign in again';
      body = 'Your session has expired. Log out on the Me tab and sign in again. Your draft is saved.';
      break;
    case 'not_configured':
      title = 'AI feedback is not set up yet';
      body = 'The feedback service is not configured on this server. Your draft is saved, so you can submit it later.';
      break;
    case 'rate_limited':
      title = 'Daily feedback limit reached';
      body = `You have used all ${error.limit || 'your'} feedback requests for today. You can ask again from ${resetTime(error.resetsAt)}. Keep revising: your draft is saved.`;
      break;
    case 'invalid_input':
      title = 'This essay cannot be checked';
      body = `An essay needs ${MIN_SUBMIT_WORDS}–${MAX_SUBMIT_WORDS} words.`;
      break;
    case 'invalid_response':
      title = 'The feedback could not be checked';
      body = 'The AI replied with something we could not verify, so nothing is shown. Try again.';
      retry = true;
      break;
    default:
      title = 'Could not reach the feedback service';
      body = 'Check your connection and try again. Your draft is saved.';
      retry = true;
  }
  return (
    <div className="writing-note" role="alert">
      <p className="writing-note-title">{title}</p>
      <p>{body}</p>
      {retry ? <Button label="Try again" variant="secondary" size="lg" onClick={onRetry} /> : null}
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
            {c.summaryUz ? <p className="muted" lang="uz">{c.summaryUz}</p> : null}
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

function TaskPrompt({task}: {task: WritingTask}) {
  return (
    <section className="writing-prompt" aria-labelledby="prompt-title">
      <h2 className="section-title" id="prompt-title">
        {task.title}
      </h2>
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
      <p className="muted" lang="uz">
        {task.tipUz}
      </p>
      <p className="muted">Practice prompt written for this app, not official IELTS material.</p>
    </section>
  );
}

/** One task's editor. Keyed by task id, so switching task starts from that task's saved draft. */
function Workspace({task, learnerId, writing}: {task: WritingTask; learnerId: string; writing: WritingState}) {
  const {saveWritingDraft, addWritingSubmission} = useProgress();
  const stored = writing.drafts[task.id];
  const [text, setText] = useState(stored?.text ?? '');
  const [elapsed, setElapsed] = useState(stored?.elapsedSec ?? 0);
  const [revisionOf, setRevisionOf] = useState<string | undefined>(stored?.revisionOf);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<FeedbackError | null>(null);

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
  const ticking = running && left > 0;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  const words = countWords(text);
  const submittable = canSubmit(text) && !loading;
  const latestSub = latestFor(writing, task.id);
  const delta = latestSub ? compareToPrevious(writing, latestSub) : null;

  const toggleTimer = () => {
    if (running) {
      dirty.current = true;
      latest.current = {...latest.current, elapsed};
      save();
    }
    setRunning(r => !r);
  };

  const submit = async () => {
    if (!canSubmit(text) || loading) return;
    setLoading(true);
    setError(null);
    setRunning(false);
    const slowTimer = setTimeout(() => setSlow(true), 200);
    const r = await requestWritingFeedback({task: task.kind, prompt: promptForServer(task), essay: text});
    clearTimeout(slowTimer);
    setSlow(false);
    setLoading(false);
    if (!r.ok) {
      setError(r);
      return;
    }
    dirty.current = false;
    addWritingSubmission(learnerId, {
      id: newId(),
      taskId: task.id,
      kind: task.kind,
      text,
      words,
      elapsedSec: elapsed,
      ...(revisionOf ? {revisionOf} : {}),
      submittedAt: new Date().toISOString(),
      feedback: r.feedback,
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

  const target = TARGET_WORDS[task.kind];
  const wordHint =
    words < MIN_SUBMIT_WORDS
      ? `${MIN_SUBMIT_WORDS - words} more to submit`
      : words > MAX_SUBMIT_WORDS
        ? `${words - MAX_SUBMIT_WORDS} over the limit`
        : words < target
          ? `aim for ${target}+`
          : 'length OK';

  return (
    <div className="writing-grid">
      <div className="writing-side">
        <TaskPrompt task={task} />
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
          description={`${task.kind === 'task1' ? 'Task 1 · 20 minutes' : 'Task 2 · 40 minutes'} · at least ${target} words`}
          value={text}
          onChange={v => {
            dirty.current = true;
            setText(v);
          }}
          rows={16}
          size="lg"
          width="100%"
          htmlMaxLength={DRAFT_MAX_CHARS}
          autoCapitalize="sentences"
          containerClassName="writing-editor"
        />
        {error ? <ErrorNote error={error} onRetry={() => void submit()} /> : null}
        <div className="writing-bar">
          <p className="writing-stat" aria-live="polite">
            <span data-testid="word-count">{words}</span> {words === 1 ? 'word' : 'words'} <span className="muted">· {wordHint}</span>
          </p>
          <p className="writing-stat" role="timer" aria-label={`Time left ${formatClock(left)}`}>
            {formatClock(left)}
            {left === 0 ? <span className="muted"> · time is up</span> : null}
          </p>
          <Button label={running ? 'Pause timer' : elapsed > 0 ? 'Resume timer' : 'Start timer'} variant="ghost" size="lg" onClick={toggleTimer} isDisabled={left === 0} />
          <span className="writing-submit">
            <Button label="Get feedback" variant="primary" size="lg" isLoading={loading} isDisabled={!submittable} onClick={() => void submit()} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** #/learn/:id/writing — IELTS Academic Writing Task 1 and Task 2 practice with AI feedback. */
export function WritingScreen() {
  const {learner, track} = useLearner();
  const {get} = useProgress();
  const writing = get(learner.id, track.id).writing ?? emptyWriting();
  const [kind, setKind] = useState<WritingKind>('task2');
  const [taskIds, setTaskIds] = useState<Record<WritingKind, string>>({
    task1: WRITING_TASKS.find(t => t.kind === 'task1')!.id,
    task2: WRITING_TASKS.find(t => t.kind === 'task2')!.id,
  });
  const tasks = WRITING_TASKS.filter(t => t.kind === kind);
  const task = tasks.find(t => t.id === taskIds[kind]) ?? tasks[0];
  const position = tasks.indexOf(task);
  const nextTask = () => setTaskIds(ids => ({...ids, [kind]: tasks[(position + 1) % tasks.length].id}));

  return (
    <main className="screen tab-screen writing-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">IELTS Writing</h1>
        <span className="muted">Write, get feedback, revise.</span>
      </header>
      <div className="writing-controls">
        <SegmentedControl label="Writing task" value={kind} onChange={v => setKind(v as WritingKind)} size="lg">
          <SegmentedControlItem value="task1" label="Task 1" />
          <SegmentedControlItem value="task2" label="Task 2" />
        </SegmentedControl>
        <Button label={`Next prompt (${position + 1} of ${tasks.length})`} variant="secondary" size="lg" onClick={nextTask} />
      </div>
      <Workspace key={task.id} task={task} learnerId={learner.id} writing={writing} />
    </main>
  );
}
