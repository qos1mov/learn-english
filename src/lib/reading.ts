import type {ReadingPassage, ReadingQuestion} from '../content/readingPassages';

export interface ReadingQuestionGrade {
  questionId: string;
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
}

export interface ReadingGradeResult {
  total: number;
  correct: number;
  percentage: number;
  band: number;
  byQuestion: Record<string, ReadingQuestionGrade>;
}

/**
 * Normalizes a learner's Reading answer for fair comparison:
 * trims edges, lowercases, collapses whitespace, normalizes quotes/dashes,
 * and strips surrounding punctuation.
 */
export function normalizeReadingAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/^[\s.,;:!?'"()]+|[\s.,;:!?'"()]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function isReadingAnswerCorrect(question: ReadingQuestion, userAnswer: string): boolean {
  const normUser = normalizeReadingAnswer(userAnswer);
  if (!normUser) return false;
  if (question.type === 'gap') {
    const valid = [question.correctAnswer, ...(question.acceptedAnswers ?? [])];
    return valid.some(ans => normalizeReadingAnswer(ans) === normUser);
  }
  return normalizeReadingAnswer(question.correctAnswer) === normUser;
}

/**
 * Maps a raw score onto the standard 40-question IELTS Academic Reading band table.
 */
export function estimateReadingBand(correct: number, total: number): number {
  if (total <= 0) return 0;
  const clamped = Math.max(0, Math.min(correct, total));
  const scaled40 = Math.round((clamped / total) * 40);
  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 33) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 27) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 19) return 5.5;
  if (scaled40 >= 15) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 10) return 4.0;
  if (scaled40 >= 6) return 3.5;
  if (scaled40 >= 3) return 3.0;
  return scaled40 > 0 ? 2.5 : 0;
}

export function gradeReadingAttempt(
  passage: ReadingPassage,
  answers: Record<string, string>,
): ReadingGradeResult {
  const byQuestion: Record<string, ReadingQuestionGrade> = {};
  let correct = 0;

  for (const q of passage.questions) {
    const userAnswer = answers[q.id] ?? '';
    const ok = isReadingAnswerCorrect(q, userAnswer);
    if (ok) correct += 1;
    byQuestion[q.id] = {
      questionId: q.id,
      isCorrect: ok,
      userAnswer,
      correctAnswer: q.correctAnswer,
    };
  }

  const total = passage.questions.length;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  return {
    total,
    correct,
    percentage,
    band: estimateReadingBand(correct, total),
    byQuestion,
  };
}

export function formatReadingTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
