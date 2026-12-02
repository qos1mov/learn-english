import {useContext, useState, type FormEvent} from 'react';
import {useOutletContext} from 'react-router';
import {Button} from '@curialy/ui/Button';
import {TextArea} from '@curialy/ui/TextArea';
import {accuracyPercent, emptyDailyActivity} from '../lib/activity';
import {todayKey} from '../lib/dates';
import {topMistakes} from '../lib/writing';
import {
  requestTutorReply,
  type TutorClientResult,
  type TutorContext,
  type TutorHistoryMessage,
} from '../lib/tutorClient';
import {ProgressContext} from '../state/ProgressContext';
import type {LearnerCtx} from './learnerContext';

export const QUICK_PROMPTS = [
  'Xatolarimni tushuntir',
  'Menga mashq ber',
  'Qoidani sodda tushuntir',
] as const;

type TutorError = Exclude<TutorClientResult, {ok: true}>;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorScreenProps {
  contextOverride?: Partial<TutorContext>;
}

function errorNotice(err: TutorError): string {
  switch (err.error) {
    case 'demo':
      return 'AI ustoz demo rejimda ishlamaydi (Supabase va server kaliti kerak). Shunga qaramay, barcha dars va mashqlar odatdagidek ishlaydi.';
    case 'not_configured':
      return 'AI ustoz hozircha serverda sozlanmagan (OLLAMA_API_KEY kiritilmagan). Ilovadagi barcha dars va mashqlar odatdagidek ishlashda davom etadi.';
    case 'unauthorized':
      return 'AI ustozdan foydalanish uchun tizimga qayta kiring.';
    case 'rate_limited':
      return `Kunlik AI limiti tugadi (${err.limit} ta so‘rov). Ertaga qayta urinib ko‘ring.`;
    case 'invalid_input':
      return 'Xabar matni juda qisqa yoki noto‘g‘ri formatda.';
    case 'network':
      return 'Internet aloqasi uzildi. Qayta urinib ko‘ring.';
    case 'invalid_response':
    case 'unavailable':
    default:
      return 'AI ustoz vaqtincha javob bera olmadi. Bir ozdan so‘ng qayta urinib ko‘ring.';
  }
}

export function TutorScreen({contextOverride}: TutorScreenProps) {
  const outlet = useOutletContext<LearnerCtx | null>();
  const progressApi = useContext(ProgressContext);

  const learnerId = outlet?.learner?.id;
  const trackId = outlet?.track?.id;
  const today = outlet?.today ?? todayKey();
  const progress = learnerId && progressApi ? progressApi.get(learnerId, trackId) : null;
  const todayStats = progress?.activity?.[today] ?? emptyDailyActivity();

  const recentMistakesFromWriting = progress?.writing
    ? topMistakes(progress.writing, 5).map(m => (m.example ? `${m.labelUz}: ${m.example}` : m.labelUz))
    : [];

  const tutorContext: TutorContext = {
    level: contextOverride?.level ?? 'A2',
    accuracyPercent:
      contextOverride?.accuracyPercent !== undefined ? contextOverride.accuracyPercent : accuracyPercent(todayStats),
    activeMinutes:
      contextOverride?.activeMinutes !== undefined
        ? contextOverride.activeMinutes
        : Math.round(todayStats.activeSeconds / 60),
    recentMistakes: contextOverride?.recentMistakes ?? recentMistakesFromWriting,
  };

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TutorError | null>(null);
  const [usageText, setUsageText] = useState<string | null>(null);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    const history: TutorHistoryMessage[] = messages.slice(-10).map(m => ({role: m.role, content: m.content}));
    const userMsg: ChatMessage = {id: `u-${Date.now()}`, role: 'user', content: text};

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setError(null);
    setLoading(true);

    const res = await requestTutorReply({
      message: text,
      history,
      context: tutorContext,
    });

    setLoading(false);

    if (!res.ok) {
      setError(res);
      return;
    }

    setMessages(prev => [...prev, {id: `a-${Date.now()}`, role: 'assistant', content: res.reply}]);
    if (res.usage) {
      setUsageText(`Bugungi limit: ${res.usage.used}/${res.usage.limit}`);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <main className="screen tab-screen" id="main">
      <header className="screen-head">
        <div>
          <h1 className="screen-title">AI Ustoz · Universal Tutor</h1>
          <p className="muted">
            Daraja: {tutorContext.level} · Faol vaqt: {tutorContext.activeMinutes} daqiqa
            {tutorContext.accuracyPercent !== null ? ` · Aniqlik: ${tutorContext.accuracyPercent}%` : ''}
          </p>
        </div>
        {usageText ? <span className="muted">{usageText}</span> : null}
      </header>

      <section className="me-section" aria-label="Tezkor savollar">
        <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px'}}>
          {QUICK_PROMPTS.map(prompt => (
            <Button
              key={prompt}
              type="button"
              label={prompt}
              variant="secondary"
              isDisabled={loading}
              onClick={() => void sendMessage(prompt)}
            />
          ))}
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          style={{
            border: '1px solid #dc2626',
            background: 'rgba(220, 38, 38, 0.08)',
            borderRadius: '12px',
            padding: '12px 14px',
            marginBottom: '12px',
          }}
        >
          {errorNotice(error)}
        </div>
      ) : null}

      <section
        aria-label="Suhbat tarixi"
        style={{
          display: 'grid',
          gap: '10px',
          marginBottom: '14px',
          minHeight: '180px',
        }}
      >
        {messages.length === 0 ? (
          <p className="muted">
            Ingliz tili qoidalari, xatolaringiz yoki mashqlar haqida o‘zbek tilida savol bering — yoki yuqoridagi tezkor tugmalardan birini bosing.
          </p>
        ) : (
          messages.map(m => (
            <article
              key={m.id}
              data-role={m.role}
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1px solid var(--line, #e4e4e7)',
                background: m.role === 'user' ? 'var(--surface-alt, #f4f4f5)' : 'var(--surface, #ffffff)',
                justifySelf: m.role === 'user' ? 'end' : 'stretch',
                maxWidth: m.role === 'user' ? '85%' : '100%',
              }}
            >
              <div style={{fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', opacity: 0.75}}>
                {m.role === 'user' ? 'Siz' : 'AI Ustoz'}
              </div>
              <div style={{whiteSpace: 'pre-wrap', lineHeight: 1.5}}>{m.content}</div>
            </article>
          ))
        )}
        {loading ? (
          <p className="muted" role="status">
            AI ustoz javob yozmoqda...
          </p>
        ) : null}
      </section>

      <form onSubmit={handleSubmit} style={{display: 'grid', gap: '10px'}}>
        <TextArea
          id="tutor-message-input"
          label="Savolingizni yozing"
          value={input}
          onChange={value => setInput(value)}
          placeholder="Masalan: Present Simple va Present Continuous farqini tushuntiring..."
          rows={3}
          isDisabled={loading}
        />
        <div>
          <Button type="submit" label="Yuborish" isDisabled={loading || !input.trim()} />
        </div>
      </form>
    </main>
  );
}
