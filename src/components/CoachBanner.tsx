import type {CoachFeedback, CoachTone} from '../lib/coach';

export interface CoachBannerProps {
  feedback: CoachFeedback;
  className?: string;
}

const TONE_STYLES: Record<CoachTone, {border: string; background: string; badgeBg: string; badgeColor: string}> = {
  strict: {
    border: '1px solid #d97706',
    background: 'rgba(217, 119, 6, 0.08)',
    badgeBg: '#d97706',
    badgeColor: '#ffffff',
  },
  praise: {
    border: '1px solid #16a34a',
    background: 'rgba(22, 163, 74, 0.08)',
    badgeBg: '#16a34a',
    badgeColor: '#ffffff',
  },
  neutral: {
    border: '1px solid var(--line, #d4d4d8)',
    background: 'var(--surface, #fafafa)',
    badgeBg: '#52525b',
    badgeColor: '#ffffff',
  },
};

export function CoachBanner({feedback, className}: CoachBannerProps) {
  const palette = TONE_STYLES[feedback.tone];

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={feedback.badge}
      className={className ? `coach-banner ${className}` : 'coach-banner'}
      data-tone={feedback.tone}
      style={{
        border: palette.border,
        background: palette.background,
        borderRadius: '14px',
        padding: '14px 16px',
        display: 'grid',
        gap: '8px',
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
        <span
          style={{
            display: 'inline-block',
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '999px',
            background: palette.badgeBg,
            color: palette.badgeColor,
          }}
        >
          {feedback.badge}
        </span>
      </div>
      <p style={{margin: 0, fontWeight: 600, lineHeight: 1.45}}>{feedback.message}</p>
      <p style={{margin: 0, fontSize: '0.92rem', opacity: 0.85}}>
        <strong>Keyingi qadam:</strong> {feedback.nextStep}
      </p>
    </section>
  );
}
