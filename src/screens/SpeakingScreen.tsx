import {useEffect, useRef, useState} from 'react';
import {Button} from '@curialy/ui/Button';
import {SegmentedControl, SegmentedControlItem} from '@curialy/ui/SegmentedControl';
import {Skeleton} from '@curialy/ui/Skeleton';
import {TextArea} from '@curialy/ui/TextArea';
import {SPEAKING_PROMPTS, type SpeakingPrompt} from '../content/speakingPrompts';
import {
  PART2_PREP_SEC,
  PART2_SPEAK_SEC,
  SPEAKING_CRITERIA,
  SPEAKING_MAX_CHARS,
  SPEAKING_MAX_WORDS,
  SPEAKING_MIN_WORDS,
  canSubmitSpeaking,
  countWords,
  formatClock,
  paceLabel,
  requestSpeakingFeedback,
  wordsPerMinute,
  type SpeakingCriterionKey,
  type SpeakingFeedback,
  type SpeakingFeedbackResult,
  type SpeakingPart,
} from '../lib/speaking';
import {isSpeechAvailable, primeAudio, speak, stopSpeaking} from '../lib/speech';
import '../theme/writing.css';

type FeedbackError = Exclude<SpeakingFeedbackResult, {ok: true}>;
type Part2Phase = 'idle' | 'prep' | 'speaking' | 'done';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {results: ArrayLike<ArrayLike<{transcript: string}> & {isFinal?: boolean}>}) => void) | null;
  onerror: ((e: {error?: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function criterionName(key: SpeakingCriterionKey): string {
  switch (key) {
    case 'fluency':
      return 'Fluency and Coherence';
    case 'lexical':
      return 'Lexical Resource';
    case 'grammar':
      return 'Grammatical Range and Accuracy';
    case 'pronunciation':
      return 'Pronunciation / Clarity';
  }
}

const band = (n: number) => n.toFixed(1);

function resetTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'ertaga' : new Intl.DateTimeFormat('uz-Latn-UZ', {weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false}).format(d);
}

function promptForServer(p: SpeakingPrompt): string {
  if (!p.cueBullets?.length) return p.question;
  return `${p.question}\n${p.cueBullets.map(b => `- ${b}`).join('\n')}`;
}

function ErrorNote({error, onRetry}: {error: FeedbackError; onRetry: () => void}) {
  let title: string;
  let body: string;
  let retry = false;
  switch (error.error) {
    case 'demo':
      title = 'Demo rejimida AI baholash mavjud emas';
      body = 'Fikr-mulohaza olish uchun ilovaga kiring.';
      break;
    case 'unauthorized':
      title = 'Qaytadan kirishingiz kerak';
      body = 'Sessiya muddati tugagan. Qaytadan kiring.';
      break;
    case 'not_configured':
      title = 'AI baholash hali sozlanmagan';
      body = 'Namuna javob bilan o‘zingizni tekshirib ko‘ring.';
      break;
    case 'rate_limited':
      title = 'Bugungi limit tugadi';
      body = `${error.limit ? `Bugun ${error.limit} ta so‘rovdan foydalandingiz.` : 'Bugungi barcha so‘rovlardan foydalandingiz.'} ${resetTime(error.resetsAt)} dan keyin yana so‘rashingiz mumkin.`;
      break;
    case 'invalid_input':
      title = 'Bu javobni tekshirib bo‘lmaydi';
      body = `Javob ${SPEAKING_MIN_WORDS}–${SPEAKING_MAX_WORDS} so‘zdan iborat bo‘lishi kerak.`;
      break;
    case 'invalid_response':
      title = 'Fikr-mulohazani tekshirib bo‘lmadi';
      body = 'AI javobini tasdiqlab bo‘lmadi, shuning uchun hech narsa ko‘rsatilmadi. Qayta urinib ko‘ring.';
      retry = true;
      break;
    case 'unavailable':
      title = 'AI xizmati hozir ishlamayapti';
      body = 'Bir ozdan so‘ng qayta urinib ko‘ring yoki namuna javob bilan solishtiring.';
      retry = true;
      break;
    case 'timeout':
      title = 'Javob juda uzoq kutildi';
      body = 'Qayta urinib ko‘ring.';
      retry = true;
      break;
    default:
      title = 'Fikr-mulohaza xizmatiga ulanib bo‘lmadi';
      body = 'Internet aloqasini tekshirib, qayta urinib ko‘ring.';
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

function SpeakingFeedbackPanel({
  feedback,
  words,
  wpm,
}: {
  feedback: SpeakingFeedback;
  words: number;
  wpm: number;
}) {
  const [playingSample, setPlayingSample] = useState(false);

  const toggleSampleAudio = async () => {
    if (playingSample) {
      stopSpeaking();
      setPlayingSample(false);
      return;
    }
    primeAudio();
    setPlayingSample(true);
    try {
      await speak(feedback.band9SampleAnswer);
    } finally {
      setPlayingSample(false);
    }
  };

  return (
    <section className="feedback" aria-labelledby="speaking-feedback-title">
      <h2 className="section-title" id="speaking-feedback-title">
        Feedback
      </h2>
      <p className="feedback-estimate">
        <strong>Taxminiy baho — rasmiy IELTS bali emas.</strong> Estimate, not an official IELTS score.
      </p>
      <p className="feedback-overall">
        Overall estimate <span className="criterion-band">{band(feedback.overall)}</span>
      </p>
      {SPEAKING_CRITERIA.map(key => {
        const c = feedback.criteria[key];
        return (
          <div className="criterion" key={key}>
            <div className="criterion-head">
              <h3 className="criterion-name">{criterionName(key)}</h3>
              <span className="criterion-band">{band(c.band)}</span>
            </div>
            <p>{c.summary}</p>
            {c.summaryUz ? (
              <p className="muted" lang="uz">
                {c.summaryUz}
              </p>
            ) : null}
            <p>
              <strong>Tip:</strong> {c.tip}
            </p>
          </div>
        );
      })}
      <div className="criterion">
        <h3 className="criterion-name">Band 9.0 sample answer</h3>
        <p>{feedback.band9SampleAnswer}</p>
        <div>
          <Button
            label={playingSample ? 'Stop audio' : 'Listen to Band 9.0 answer'}
            variant="secondary"
            size="lg"
            onClick={() => void toggleSampleAudio()}
            isDisabled={!isSpeechAvailable() && typeof Audio === 'undefined'}
          />
        </div>
      </div>
      {feedback.nextSteps.length > 0 ? (
        <div className="criterion">
          <h3 className="criterion-name">Next steps</h3>
          <ul className="next-steps">
            {feedback.nextSteps.map((s, n) => (
              <li key={n}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="muted">
        {words} words{wpm > 0 ? ` · ${wpm} wpm (${paceLabel(wpm)})` : ''} · checked by {feedback.model}
      </p>
    </section>
  );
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
        <h3 className="criterion-name">Band 9.0 phrases</h3>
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

function SpeakingWorkspace({prompt}: {prompt: SpeakingPrompt}) {
  const [transcript, setTranscript] = useState('');
  const [notes, setNotes] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speakingActive, setSpeakingActive] = useState(false);

  // Part 2 timers: 1-min prep countdown + 2-min speaking countdown
  const [part2Phase, setPart2Phase] = useState<Part2Phase>('idle');
  const [prepLeft, setPrepLeft] = useState(PART2_PREP_SEC);
  const [speakLeft, setSpeakLeft] = useState(PART2_SPEAK_SEC);

  // SpeechRecognition state
  const speechSupported = getSpeechRecognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Feedback request state
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<FeedbackError | null>(null);
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);

  // Stop speech / mic on unmount
  useEffect(
    () => () => {
      stopSpeaking();
      recognitionRef.current?.stop();
    },
    [],
  );

  // Part 1 & Part 3 elapsed speaking timer
  useEffect(() => {
    if (prompt.part === 'part2' || !speakingActive) return;
    const id = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [prompt.part, speakingActive]);

  // Part 2 strict 1-minute prep timer -> transitions automatically to 2-minute speaking timer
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

  // Part 2 strict 2-minute speaking timer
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

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = event => {
      let chunk = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript?.trim();
        if (text && (res.isFinal === undefined || res.isFinal)) {
          chunk += (chunk ? ' ' : '') + text;
        }
      }
      if (chunk) {
        setTranscript(prev => (prev ? `${prev.trim()} ${chunk}` : chunk).slice(0, SPEAKING_MAX_CHARS));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
    if (prompt.part === 'part2' && part2Phase === 'idle') {
      setPart2Phase('speaking');
    } else if (prompt.part !== 'part2') {
      setSpeakingActive(true);
    }
  };

  const words = countWords(transcript);
  const wpm = wordsPerMinute(words, elapsedSec);
  const submittable = canSubmitSpeaking(transcript) && !loading;

  const submit = async () => {
    if (!canSubmitSpeaking(transcript) || loading) return;
    recognitionRef.current?.stop();
    setListening(false);
    setSpeakingActive(false);
    setLoading(true);
    setError(null);
    const slowTimer = setTimeout(() => setSlow(true), 200);
    const res = await requestSpeakingFeedback({
      part: prompt.part,
      prompt: promptForServer(prompt),
      transcript,
      ...(elapsedSec > 0 ? {durationSec: elapsedSec} : {}),
    });
    clearTimeout(slowTimer);
    setSlow(false);
    setLoading(false);
    if (!res.ok) {
      setError(res);
      return;
    }
    setFeedback(res.feedback);
  };

  const wordHint =
    words < SPEAKING_MIN_WORDS
      ? `${SPEAKING_MIN_WORDS - words} more to submit`
      : words > SPEAKING_MAX_WORDS
        ? `${words - SPEAKING_MAX_WORDS} over the limit`
        : wpm > 0
          ? `${wpm} wpm · ${paceLabel(wpm)}`
          : 'ready for feedback';

  return (
    <div className="writing-grid">
      <div className="writing-side">
        <PromptCard prompt={prompt} />
        {slow ? (
          <div className="feedback" aria-busy="true" aria-label="Loading feedback">
            <Skeleton height={28} width="60%" />
            <Skeleton height={64} index={1} />
            <Skeleton height={64} index={2} />
            <Skeleton height={64} index={3} />
          </div>
        ) : feedback ? (
          <SpeakingFeedbackPanel feedback={feedback} words={words} wpm={wpm} />
        ) : null}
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
                <Button
                  label="Start speaking now"
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    setPart2Phase('speaking');
                  }}
                />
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

        <div className="writing-controls">
          {speechSupported ? (
            <Button label={listening ? 'Stop microphone' : 'Start microphone'} variant={listening ? 'primary' : 'secondary'} size="lg" onClick={toggleMic} />
          ) : (
            <p className="muted">Voice dictation is unavailable in this browser — type or paste your spoken response below.</p>
          )}
        </div>

        <TextArea
          label="Your spoken response (transcript)"
          description={`At least ${SPEAKING_MIN_WORDS} words. Edit the transcript if needed before requesting feedback.`}
          value={transcript}
          onChange={v => setTranscript(v.slice(0, SPEAKING_MAX_CHARS))}
          rows={10}
          size="lg"
          width="100%"
          htmlMaxLength={SPEAKING_MAX_CHARS}
          autoCapitalize="sentences"
          containerClassName="writing-editor"
        />

        {error ? <ErrorNote error={error} onRetry={() => void submit()} /> : null}

        <div className="writing-bar">
          <p className="writing-stat" aria-live="polite">
            <span data-testid="speaking-word-count">{words}</span> {words === 1 ? 'word' : 'words'}{' '}
            <span className="muted">· {wordHint}</span>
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
            <Button label="Get feedback" variant="primary" size="lg" isLoading={loading} isDisabled={!submittable} onClick={() => void submit()} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** IELTS Speaking Simulator (Parts 1, 2 and 3) with timers, mic/transcript input and AI feedback. */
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
        <span className="muted">Practise Parts 1, 2 and 3 with Band 9.0 feedback.</span>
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
