import {useState} from 'react';
import {Button} from '@curialy/ui/Button';
import type {LevelCheckpoint} from '../content/levelSchema';
import {gradeLevelExam, type LevelExamResult} from '../lib/mastery';

/**
 * A1+ unit checks and the final integrated level assessment (ROADMAP 5.2).
 * One checkpoint at a time; results are shown with text, never colour alone.
 */
export function CheckpointPanel({checkpoints}: {checkpoints: LevelCheckpoint[]}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<LevelExamResult | null>(null);

  if (checkpoints.length === 0) {
    return <p className="muted">Bu daraja uchun tekshiruvlar hali yo'q.</p>;
  }

  const active = checkpoints.find(c => c.id === activeId) ?? null;

  const open = (id: string) => {
    setActiveId(id);
    setAnswers({});
    setResult(null);
  };

  if (!active) {
    return (
      <section aria-label="Tekshiruvlar" style={{display: 'grid', gap: 12}}>
        {checkpoints.map(c => (
          <article key={c.id} className="checkpoint-card" style={{display: 'grid', gap: 8, padding: 16, border: '1px solid var(--line)', borderRadius: 12}}>
            <span className="ielts-badge">{c.kind === 'final' ? 'Yakuniy test' : 'Unit tekshiruvi'} · {c.day}-kun</span>
            <h3 style={{margin: 0, fontSize: '1.05rem'}}>{c.title}</h3>
            <p className="muted" style={{margin: 0}}>{c.questions.length} ta savol · o'tish bali {c.passMark}%</p>
            <Button label="Boshlash" variant="primary" onClick={() => open(c.id)} />
          </article>
        ))}
      </section>
    );
  }

  const allAnswered = active.questions.every(q => typeof answers[q.id] === 'number');

  return (
    <section aria-label={active.title} style={{display: 'grid', gap: 12}}>
      <div>
        <Button label="Ro'yxatga qaytish" variant="ghost" onClick={() => setActiveId(null)} />
      </div>
      <h3 style={{margin: 0}}>{active.title}</h3>
      {result ? (
        <div role="status" aria-label="Natija" style={{display: 'grid', gap: 6}}>
          <strong>Natija: {result.scorePercent}% ({result.correctCount} / {result.totalCount})</strong>
          <span>
            {result.passed
              ? `O'tdi (${active.passMark}% yoki undan yuqori). Keyingi darslarga davom eting.`
              : `Hali emas (${active.passMark}% kerak). Quyidagi izohlarni o'qib, mavzuni takrorlang va yana urinib ko'ring.`}
          </span>
        </div>
      ) : null}
      {active.questions.map((q, idx) => {
        const chosen = answers[q.id];
        const missed = result?.missed.find(m => m.question.id === q.id);
        return (
          <article key={q.id} style={{display: 'grid', gap: 8, padding: 16, border: '1px solid var(--line)', borderRadius: 12}}>
            <span className="muted" style={{fontSize: '0.875rem'}}>{idx + 1} / {active.questions.length}</span>
            <h4 style={{margin: 0, fontSize: '1rem'}}>{q.prompt}</h4>
            <div role="group" aria-label={`${idx + 1}-savol javoblari`} style={{display: 'grid', gap: 8}}>
              {q.options.map((opt, i) => (
                <button
                  key={opt}
                  type="button"
                  className="ielts-pill"
                  aria-pressed={chosen === i}
                  disabled={Boolean(result)}
                  style={{minHeight: 44, textAlign: 'left'}}
                  onClick={() => setAnswers(prev => ({...prev, [q.id]: i}))}
                >
                  {chosen === i ? '[Tanlandi] ' : ''}{opt}
                </button>
              ))}
            </div>
            {result ? (
              <p style={{margin: 0}}>
                <strong>{missed ? `Noto'g'ri. To'g'ri javob: "${q.options[q.correctIndex]}"` : "To'g'ri"}</strong>
                {' '}{q.explanationUz}
              </p>
            ) : null}
          </article>
        );
      })}
      {result ? (
        <Button label="Qayta urinish" variant="primary" onClick={() => open(active.id)} />
      ) : (
        <Button
          label={allAnswered ? 'Tekshirish' : 'Barcha savollarga javob bering'}
          variant="primary"
          isDisabled={!allAnswered}
          onClick={() => setResult(gradeLevelExam({passMark: active.passMark, questions: active.questions}, answers))}
        />
      )}
    </section>
  );
}
