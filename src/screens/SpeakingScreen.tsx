import {useEffect, useRef, useState} from 'react';
import {Button} from '@curialy/ui/Button';
import {SegmentedControl, SegmentedControlItem} from '@curialy/ui/SegmentedControl';
import {TextArea} from '@curialy/ui/TextArea';
import {SPEAKING_PROMPTS, type SpeakingPrompt} from '../content/speakingPrompts';
import {
  PART2_PREP_SEC,
  PART2_SPEAK_SEC,
  SPEAKING_MAX_CHARS,
  countWords,
  formatClock,
  paceLabel,
  wordsPerMinute,
  type SpeakingPart,
} from '../lib/speaking';
import {isSpeechAvailable, primeAudio, speak, stopSpeaking} from '../lib/speech';
import {recordEvidence} from '../lib/evidence';
import {useLearner} from './learnerContext';
import {SPEAKING_MIN_WORDS} from '../lib/speaking';
import {checkWriting, type CheckResult} from '../lib/writingEngine';
import {WritingCheckPanel} from '../components/WritingCheckPanel';
import '../theme/writing.css';

type Part2Phase = 'idle' | 'prep' | 'speaking' | 'done';
type RecState = 'idle' | 'recording' | 'recorded' | 'denied' | 'unsupported';

const SELF_CHECK = [
  'Savolning barcha qismlariga javob berdim',
  'To‘liq gaplar bilan gapirdim',
  'Foydali iboralardan kamida bittasini ishlatdim',
];

const recorderSupported = () =>
  typeof MediaRecorder !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

/** Records to memory only: the audio never leaves the device and is dropped when the screen closes. */
function useLocalRecorder() {
  const [state, setState] = useState<RecState>(() => (recorderSupported() ? 'idle' : 'unsupported'));
  const [url, setUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  useEffect(() => () => recRef.current?.stream.getTracks().forEach(t => t.stop()), []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = e => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setUrl(URL.createObjectURL(new Blob(chunks, {type: rec.mimeType || 'audio/webm'})));
        setState('recorded');
      };
      recRef.current = rec;
      rec.start();
      setState('recording');
    } catch {
      setState('denied');
    }
  };
  const stop = () => recRef.current?.stop();
  const discard = () => {
    setUrl(null);
    setState('idle');
  };
  return {state, url, start, stop, discard};
}

function PromptCard({prompt}: {prompt: SpeakingPrompt}) {
  return (
    <section className="writing-prompt" aria-labelledby="speaking-prompt-title">
      <h2 className="section-title" id="speaking-prompt-title">
        {prompt.topic}
      </h2>
      <p>{prompt.question}</p>
      {prompt.cueBullets?.length ? (
        <ul className="next-steps">
          {prompt.cueBullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      ) : null}
      <div>
        <Button
          label="Listen to question"
          variant="ghost"
          size="lg"
          onClick={() => {
            primeAudio();
            void speak(prompt.question);
          }}
          isDisabled={!isSpeechAvailable() && typeof Audio === 'undefined'}
        />
      </div>
      <div className="criterion">
        <h3 className="criterion-name">Foydali iboralar</h3>
        <ul className="next-steps">
          {prompt.band9Phrases.map((phrase, i) => (
            <li key={i}>{phrase}</li>
          ))}
        </ul>
      </div>
      <p className="muted" lang="uz">
        {prompt.tipUz}
      </p>
    </section>
  );
}

function Recorder() {
  const rec = useLocalRecorder();
  return (
    <div className="writing-note" aria-label="Ovoz yozish">
      <p className="muted" lang="uz">
        Ovozingiz faqat shu qurilmada qoladi; avtomatik baholanmaydi.
      </p>
      {rec.state === 'unsupported' ? (
        <p role="status">Bu brauzer ovoz yozishni qo‘llamaydi. Javobingizni pastga yozing.</p>
      ) : null}
      {rec.state === 'denied' ? (
        <p role="alert">Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering yoki javobni yozing.</p>
      ) : null}
      <div className="writing-controls">
        {rec.state === 'idle' || rec.state === 'denied' ? (
          <Button label="Yozishni boshlash" variant="secondary" size="lg" onClick={() => void rec.start()} />
        ) : null}
        {rec.state === 'recording' ? (
          <>
            <span className="writing-stat" role="status">Yozilmoqda</span>
            <Button label="To‘xtatish" variant="primary" size="lg" onClick={rec.stop} />
          </>
        ) : null}
        {rec.state === 'recorded' && rec.url ? (
          <>
            <audio controls src={rec.url} aria-label="Yozilgan javobingiz" />
            <Button label="O‘chirish va qayta yozish" variant="ghost" size="lg" onClick={rec.discard} />
          </>
        ) : null}
      </div>
    </div>
  );
}

function SpeakingWorkspace({prompt}: {prompt: SpeakingPrompt}) {
  const ctx = useLearner() as ReturnType<typeof useLearner> | undefined;
  const [transcript, setTranscript] = useState('');
  const [notes, setNotes] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speakingActive, setSpeakingActive] = useState(false);
  const [part2Phase, setPart2Phase] = useState<Part2Phase>('idle');
  const [prepLeft, setPrepLeft] = useState(PART2_PREP_SEC);
  const [speakLeft, setSpeakLeft] = useState(PART2_SPEAK_SEC);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [checked, setChecked] = useState<boolean[]>(SELF_CHECK.map(() => false));

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (prompt.part === 'part2' || !speakingActive) return;
    const id = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [prompt.part, speakingActive]);

  useEffect(() => {
    if (prompt.part !== 'part2' || part2Phase !== 'prep') return;
    const id = setInterval(() => {
      setPrepLeft(prev => {
        if (prev <= 1) {
          setPart2Phase('speaking');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [prompt.part, part2Phase]);

  useEffect(() => {
    if (prompt.part !== 'part2' || part2Phase !== 'speaking') return;
    const id = setInterval(() => {
      setElapsedSec(e => e + 1);
      setSpeakLeft(prev => {
        if (prev <= 1) {
          setPart2Phase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [prompt.part, part2Phase]);

  const words = countWords(transcript);
  // Record evidence for Guided Day when enough words are entered
  useEffect(() => {
    if (ctx && words >= SPEAKING_MIN_WORDS) {
      recordEvidence(ctx.learner.id, ctx.today, 'speaking', prompt.id, words);
    }
  }, [words, ctx, prompt.id]);
  const wpm = wordsPerMinute(words, elapsedSec);
  const wordHint = wpm > 0 ? `${wpm} wpm · ${paceLabel(wpm)}` : 'aytganingizni yozing';
  const runCheck = () => {
    setSpeakingActive(false);
    setResult(checkWriting({text: transcript, stage: 'B2'}));
  };

  return (
    <div className="writing-grid">
      <div className="writing-side">
        <PromptCard prompt={prompt} />
        {result ? <WritingCheckPanel result={result} text={transcript} /> : null}
      </div>

      <div className="writing-main">
        {prompt.part === 'part2' ? (
          <div className="writing-note" aria-label="Part 2 timers">
            <p className="writing-note-title">Part 2 Cue Card Timers</p>
            <div className="writing-controls">
              <span className="writing-stat" role="timer" aria-label={`Prep timer ${formatClock(prepLeft)}`}>
                Prep: {formatClock(prepLeft)}
              </span>
              <span className="writing-stat" role="timer" aria-label={`Speaking timer ${formatClock(speakLeft)}`}>
                Speak: {formatClock(speakLeft)}
              </span>
              {part2Phase === 'idle' ? (
                <Button label="Start 1-min prep" variant="secondary" size="lg" onClick={() => setPart2Phase('prep')} />
              ) : null}
              {part2Phase === 'prep' ? (
                <Button label="Start speaking now" variant="primary" size="lg" onClick={() => setPart2Phase('speaking')} />
              ) : null}
              {part2Phase === 'speaking' ? (
                <Button label="Finish speaking" variant="ghost" size="lg" onClick={() => setPart2Phase('done')} />
              ) : null}
              {part2Phase !== 'idle' ? (
                <Button
                  label="Reset timers"
                  variant="ghost"
                  size="lg"
                  onClick={() => {
                    setPart2Phase('idle');
                    setPrepLeft(PART2_PREP_SEC);
                    setSpeakLeft(PART2_SPEAK_SEC);
                    setElapsedSec(0);
                  }}
                />
              ) : null}
            </div>
            <TextArea
              label="Prep notes (1 min)"
              description="Jot down keywords for each bullet point."
              value={notes}
              onChange={setNotes}
              rows={3}
              size="lg"
              width="100%"
              containerClassName="writing-editor"
            />
          </div>
        ) : null}

        <Recorder />

        <fieldset className="writing-note">
          <legend className="writing-note-title">O‘zingizni tekshiring</legend>
          {SELF_CHECK.map((label, i) => (
            <label key={label} style={{display: 'flex', gap: 8, alignItems: 'center', minHeight: 44}}>
              <input
                type="checkbox"
                checked={checked[i]}
                onChange={e => setChecked(c => c.map((v, j) => (j === i ? e.target.checked : v)))}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <TextArea
          label="Aytganingizni yozing"
          description="Yozilgan javob shu qurilmada qoidalar bilan tekshiriladi."
          value={transcript}
          onChange={v => setTranscript(v.slice(0, SPEAKING_MAX_CHARS))}
          rows={10}
          size="lg"
          width="100%"
          htmlMaxLength={SPEAKING_MAX_CHARS}
          autoCapitalize="sentences"
          containerClassName="writing-editor"
        />

        <div className="writing-bar">
          <p className="writing-stat" aria-live="polite">
            <span data-testid="speaking-word-count">{words}</span> so‘z <span className="muted">· {wordHint}</span>
          </p>
          {prompt.part !== 'part2' ? (
            <>
              <p className="writing-stat" role="timer" aria-label={`Speaking time ${formatClock(elapsedSec)}`}>
                {formatClock(elapsedSec)}
              </p>
              <Button
                label={speakingActive ? 'Pause timer' : elapsedSec > 0 ? 'Resume timer' : 'Start timer'}
                variant="ghost"
                size="lg"
                onClick={() => setSpeakingActive(a => !a)}
              />
            </>
          ) : null}
          <span className="writing-submit">
            <Button label="Tekshirish" variant="primary" size="lg" isDisabled={words === 0} onClick={runCheck} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** IELTS Speaking practice (Parts 1, 2 and 3): timers, on-device recording, self-check and a local rule check. */
export function SpeakingScreen() {
  const [part, setPart] = useState<SpeakingPart>('part1');
  const [promptIds, setPromptIds] = useState<Record<SpeakingPart, string>>({
    part1: SPEAKING_PROMPTS.find(p => p.part === 'part1')!.id,
    part2: SPEAKING_PROMPTS.find(p => p.part === 'part2')!.id,
    part3: SPEAKING_PROMPTS.find(p => p.part === 'part3')!.id,
  });

  const prompts = SPEAKING_PROMPTS.filter(p => p.part === part);
  const prompt = prompts.find(p => p.id === promptIds[part]) ?? prompts[0];
  const position = prompts.indexOf(prompt);
  const nextPrompt = () => setPromptIds(ids => ({...ids, [part]: prompts[(position + 1) % prompts.length].id}));

  return (
    <main className="screen tab-screen writing-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">IELTS Speaking</h1>
        <span className="muted">Part 1, 2 va 3 ni mashq qiling: ovoz shu qurilmada yoziladi, yozgan javobingiz darhol tekshiriladi.</span>
      </header>
      <div className="writing-controls">
        <SegmentedControl label="Speaking part" value={part} onChange={v => setPart(v as SpeakingPart)} size="lg">
          <SegmentedControlItem value="part1" label="Part 1" />
          <SegmentedControlItem value="part2" label="Part 2" />
          <SegmentedControlItem value="part3" label="Part 3" />
        </SegmentedControl>
        <Button label={`Next prompt (${position + 1} of ${prompts.length})`} variant="secondary" size="lg" onClick={nextPrompt} />
      </div>
      <SpeakingWorkspace key={prompt.id} prompt={prompt} />
    </main>
  );
}
