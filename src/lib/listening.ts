import type {ListeningQuestion, ListeningSection} from '../content/listeningTests';

export interface ListeningQuestionGrade {
  questionId: string;
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
}

export interface ListeningGradeResult {
  total: number;
  correct: number;
  percentage: number;
  band: number;
  byQuestion: Record<string, ListeningQuestionGrade>;
}

/**
 * Normalizes a learner's Listening answer (case, whitespace, currency/punctuation).
 */
export function normalizeListeningAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/^[£$]+/, '')
    .replace(/^[\s.,;:!?'"()]+|[\s.,;:!?'"()]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function isListeningAnswerCorrect(question: ListeningQuestion, userAnswer: string): boolean {
  const normUser = normalizeListeningAnswer(userAnswer);
  if (!normUser) return false;
  if (question.type === 'gap') {
    const valid = [question.correctAnswer, ...(question.acceptedAnswers ?? [])];
    return valid.some(ans => normalizeListeningAnswer(ans) === normUser);
  }
  return normalizeListeningAnswer(question.correctAnswer) === normUser;
}

/**
 * Maps a raw score onto the standard 40-question IELTS Listening band table.
 */
export function estimateListeningBand(correct: number, total: number): number {
  if (total <= 0) return 0;
  const clamped = Math.max(0, Math.min(correct, total));
  const scaled40 = Math.round((clamped / total) * 40);
  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 32) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 26) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 18) return 5.5;
  if (scaled40 >= 16) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 11) return 4.0;
  if (scaled40 >= 8) return 3.5;
  if (scaled40 >= 5) return 3.0;
  return scaled40 > 0 ? 2.5 : 0;
}

export function gradeListeningAttempt(
  section: ListeningSection,
  answers: Record<string, string>,
): ListeningGradeResult {
  const byQuestion: Record<string, ListeningQuestionGrade> = {};
  let correct = 0;

  for (const q of section.questions) {
    const userAnswer = answers[q.id] ?? '';
    const ok = isListeningAnswerCorrect(q, userAnswer);
    if (ok) correct += 1;
    byQuestion[q.id] = {
      questionId: q.id,
      isCorrect: ok,
      userAnswer,
      correctAnswer: q.correctAnswer,
    };
  }

  const total = section.questions.length;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  return {
    total,
    correct,
    percentage,
    band: estimateListeningBand(correct, total),
    byQuestion,
  };
}
