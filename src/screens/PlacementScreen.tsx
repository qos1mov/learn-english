import {useState, type CSSProperties} from 'react';
import {Button} from '@curialy/ui/Button';
import {ProgressBar} from '@curialy/ui/ProgressBar';
import {PLACEMENT_QUESTIONS, type PlacementSkill} from '../content/placementTest';
import {SKILL_LABELS, scorePlacement, type PlacementResult} from '../lib/placement';

export interface PlacementScreenProps {
  onComplete?: (result: PlacementResult) => void;
}

type Phase = 'intro' | 'quiz' | 'result';

const cardStyle: CSSProperties = {
  background: 'var(--paper, #ffffff)',
  border: '1px solid var(--line, #c9d3e6)',
  borderRadius: 'var(--radius-card, 24px)',
  padding: 'var(--space-5, 24px)',
  boxShadow: 'var(--ring)',
  display: 'grid',
  gap: 'var(--space-4, 16px)',
};

const pillStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 12px',
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  background: 'var(--track-g1-tint, #e3ecff)',
  color: 'var(--track-g1, #1d5fd1)',
  width: 'fit-content',
};

const passageStyle: CSSProperties = {
  background: 'var(--page, #f3f7ff)',
  borderLeft: '4px solid var(--track-g1, #1d5fd1)',
  borderRadius: 12,
  padding: '12px 16px',
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ink, #172033)',
  margin: 0,
};

const SKILL_ORDER: PlacementSkill[] = ['vocab', 'grammar', 'reading', 'listening'];

/**
 * 5-minute adaptive IELTS diagnostic test (Vocabulary, Uzbek-trap Grammar,
 * Mini-Reading T/F/NG, and Listening Paraphrase) with Band 9.0 Uzbek+English roadmap.
 */
export function PlacementScreen({onComplete}: PlacementScreenProps = {}) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => PLACEMENT_QUESTIONS.map(() => null));
  const [result, setResult] = useState<PlacementResult | null>(null);

  const total = PLACEMENT_QUESTIONS.length;
  const current = PLACEMENT_QUESTIONS[step];
  const selected = answers[step];

  function startQuiz() {
    setAnswers(PLACEMENT_QUESTIONS.map(() => null));
    setStep(0);
    setResult(null);
    setPhase('quiz');
  }

  function selectOption(optionIdx: number) {
    setAnswers(prev => {
      const next = [...prev];
      next[step] = optionIdx;
      return next;
    });
  }

  function goNext() {
    if (step < total - 1) {
      setStep(s => s + 1);
      return;
    }
    const scored = scorePlacement(answers);
    setResult(scored);
    setPhase('result');
    onComplete?.(scored);
  }

  function goBack() {
    if (step > 0) setStep(s => s - 1);
  }

  if (phase === 'intro') {
    return (
      <main className="screen tab-screen" id="main">
        <header className="screen-head">
          <h1 className="screen-title">5 daqiqalik IELTS daraja aniqlash testi</h1>
        </header>

        <section className="card" style={cardStyle} aria-label="Test haqida">
          <span style={pillStyle}>A1 → C2 · Band 4.0–9.0</span>
          <p style={{margin: 0, color: 'var(--slate, #475069)', lineHeight: 1.6}}>
            12 ta qisqa savol orqali hozirgi IELTS darajangizni, eng zaif ko'nikmangizni va Band 9.0 ga chiqish uchun
            kunlik shaxsiy rejangizni aniqlaymiz.
          </p>
          <ul style={{margin: 0, paddingLeft: 20, color: 'var(--ink, #172033)', display: 'grid', gap: 8, lineHeight: 1.5}}>
            <li>
              <strong>So'z boyligi:</strong> A1 dan C2 gacha aniq so'z tanlash
            </li>
            <li>
              <strong>Grammatika:</strong> O'zbekcha tarjima tuzoqlaridan himoya
            </li>
            <li>
              <strong>O'qish:</strong> True / False / Not Given matn tahlili
            </li>
            <li>
              <strong>Tinglab tushunish:</strong> Ma'nodosh iboralar va chalg'ituvchi so'zlar
            </li>
          </ul>
          <Button label="Testni boshlash" variant="primary" size="lg" width="100%" onClick={startQuiz} />
        </section>
      </main>
    );
  }

  if (phase === 'quiz' && current) {
    const skillInfo = SKILL_LABELS[current.skill];
    const isLast = step === total - 1;
    return (
      <main className="screen tab-screen" id="main">
        <header className="screen-head" style={{display: 'grid', gap: 10}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
            <span style={pillStyle}>
              {skillInfo.uz} · {current.cefr}
            </span>
            <span style={{fontSize: 14, fontWeight: 600, color: 'var(--slate, #475069)'}}>
              {step + 1} / {total}
            </span>
          </div>
          <ProgressBar
            label="Test jarayoni"
            value={step + 1}
            max={total}
            variant="accent"
            hasValueLabel
            formatValueLabel={(v: number, max: number) => `${v} / ${max}`}
          />
        </header>

        <section className="card" style={cardStyle} aria-live="polite">
          {current.passage ? <blockquote style={passageStyle}>{current.passage}</blockquote> : null}
          <h2 className="section-title" style={{margin: 0, fontSize: 18, lineHeight: 1.45}}>
            {current.question}
          </h2>

          <div className="choice-grid" role="radiogroup" aria-label={current.question}>
            {current.options.map((opt, idx) => {
              const isSelected = selected === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-pressed={isSelected}
                  className={`choice${isSelected ? ' is-selected' : ''}`}
                  onClick={() => selectOption(idx)}
                >
                  <span className="choice-text">{opt}</span>
                </button>
              );
            })}
          </div>

          <div style={{display: 'flex', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap'}}>
            <Button label="Orqaga" variant="secondary" size="lg" isDisabled={step === 0} onClick={goBack} />
            <Button
              label={isLast ? 'Natijani ko‘rish' : 'Keyingisi'}
              variant="primary"
              size="lg"
              isDisabled={selected === null}
              onClick={goNext}
            />
          </div>
        </section>
      </main>
    );
  }

  if (!result) return null;
  const weakest = SKILL_LABELS[result.weakestSkill];

  return (
    <main className="screen tab-screen" id="main">
      <header className="screen-head">
        <h1 className="screen-title">Sizning IELTS natijangiz</h1>
      </header>

      {/* Summary Band + CEFR + Weakest Skill */}
      <section className="card" style={cardStyle} aria-label="Umumiy natija">
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16}}>
          <div>
            <div style={{fontSize: 13, fontWeight: 600, color: 'var(--slate, #475069)'}}>Taxminiy IELTS Band</div>
            <div style={{fontSize: 44, fontWeight: 800, lineHeight: 1.1, color: 'var(--track-g1, #1d5fd1)'}}>
              {result.overallBand.toFixed(1)}
            </div>
          </div>
          <div style={{display: 'grid', gap: 6, textAlign: 'right'}}>
            <span style={pillStyle}>CEFR: {result.cefr}</span>
            <span style={{fontSize: 14, color: 'var(--slate, #475069)'}}>
              To'g'ri javoblar: {result.correctCount} / {result.totalCount}
            </span>
          </div>
        </div>

        <div
          style={{
            background: 'var(--sun-tint, #fff4d1)',
            border: '1px solid var(--g-time-border, #c98f00)',
            borderRadius: 14,
            padding: '12px 14px',
            color: 'var(--g-time-text, #6b4a00)',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <strong>Asosiy e'tibor kerak bo'lgan yo'nalish:</strong> {weakest.uz} ({weakest.en}) —{' '}
          <strong>{result.skillBands[result.weakestSkill].toFixed(1)}</strong>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
          }}
        >
          {SKILL_ORDER.map(skill => (
            <div
              key={skill}
              style={{
                border: '1px solid var(--line, #c9d3e6)',
                borderRadius: 12,
                padding: '10px 12px',
                background: skill === result.weakestSkill ? 'var(--coral-tint, #ffe2dc)' : 'var(--page, #f3f7ff)',
              }}
            >
              <div style={{fontSize: 12, color: 'var(--slate, #475069)', fontWeight: 600}}>{SKILL_LABELS[skill].uz}</div>
              <div style={{fontSize: 20, fontWeight: 700, color: 'var(--ink, #172033)'}}>
                {result.skillBands[skill].toFixed(1)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Personalized Band 9.0 Roadmap */}
      <section className="card" style={cardStyle} aria-label="Band 9.0 kunlik reja">
        <h2 className="section-title" style={{margin: 0}}>
          Band 9.0 ga chiqish uchun kunlik rejangiz
        </h2>
        <div style={{display: 'grid', gap: 12}}>
          {result.roadmap.map((item, i) => (
            <div
              key={item.id}
              style={{
                border: '1px solid var(--line, #c9d3e6)',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'grid',
                gap: 6,
              }}
            >
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                <strong style={{fontSize: 15, color: 'var(--ink, #172033)'}}>
                  {i + 1}. {item.titleUz}
                </strong>
                <span style={{fontSize: 12, fontWeight: 700, color: 'var(--track-g1, #1d5fd1)', whiteSpace: 'nowrap'}}>
                  {item.dailyMinutes} daqiqa/kun
                </span>
              </div>
              <div style={{fontSize: 13, fontWeight: 600, color: 'var(--slate, #475069)'}}>{item.titleEn}</div>
              <p style={{margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--ink, #172033)'}}>{item.actionUz}</p>
              <p style={{margin: 0, fontSize: 13, lineHeight: 1.45, color: 'var(--slate, #475069)'}}>{item.actionEn}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple Uzbek Explanations for Missed Questions */}
      {result.missed.length > 0 ? (
        <section className="card" style={cardStyle} aria-label="Xato qilingan savollar tahlili">
          <h2 className="section-title" style={{margin: 0}}>
            Xato qilingan savollar tahlili ({result.missed.length})
          </h2>
          <div style={{display: 'grid', gap: 12}}>
            {result.missed.map(({question, selectedIndex}) => (
              <div
                key={question.id}
                style={{
                  border: '1px solid var(--line, #c9d3e6)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  display: 'grid',
                  gap: 6,
                  background: 'var(--page, #f3f7ff)',
                }}
              >
                <strong style={{fontSize: 14, color: 'var(--ink, #172033)'}}>{question.question}</strong>
                <div style={{fontSize: 13, color: 'var(--g-verb-text, #b3261e)'}}>
                  Sizning javobingiz: {selectedIndex !== null ? question.options[selectedIndex] : 'Tanlanmadi'}
                </div>
                <div style={{fontSize: 13, color: 'var(--g-subject-text, #1c6b3a)', fontWeight: 600}}>
                  To'g'ri javob: {question.options[question.correctIndex]}
                </div>
                <p style={{margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--ink, #172033)'}}>
                  {question.explanationUz}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <Button label="Testni qaytadan topshirish" variant="secondary" size="lg" width="100%" onClick={startQuiz} />
    </main>
  );
}
