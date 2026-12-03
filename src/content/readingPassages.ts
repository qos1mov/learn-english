import {bank} from './store';
export type ReadingParagraphId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type ReadingQuestionType = 'tfng' | 'mcq' | 'heading' | 'gap';

export interface ReadingVocabItem {
  word: string;
  ipa: string;
  meaningUz: string;
}

export interface ReadingParagraph {
  id: ReadingParagraphId;
  text: string;
}

export interface ReadingQuestion {
  id: string;
  type: ReadingQuestionType;
  prompt: string;
  options?: string[];
  wordLimit?: number;
  correctAnswer: string;
  acceptedAnswers?: string[];
  evidenceParagraphId: ReadingParagraphId;
  evidenceQuote: string;
  trapExplanationUz: string;
}

export interface ReadingPassage {
  id: string;
  number: 1 | 2 | 3;
  bandRange: string;
  title: string;
  subtitle: string;
  topicUz: string;
  recommendedMinutes: number;
  paragraphs: ReadingParagraph[];
  vocabulary: ReadingVocabItem[];
  questions: ReadingQuestion[];
}

export const READING_PASSAGES: ReadingPassage[] = bank<ReadingPassage>('reading');
