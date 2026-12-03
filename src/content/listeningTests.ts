import {bank} from './store';
export type ListeningQuestionType = 'gap' | 'mcq' | 'matching';

export interface ListeningTranscriptLine {
  speaker: string;
  text: string;
  paraphraseNoteUz?: string;
}

export interface ListeningQuestion {
  id: string;
  type: ListeningQuestionType;
  prompt: string;
  options?: string[];
  wordLimit?: number;
  correctAnswer: string;
  acceptedAnswers?: string[];
  transcriptLineIndex: number;
  trapExplanationUz: string;
}

export interface ListeningSection {
  id: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  contextUz: string;
  bandRange: string;
  transcript: ListeningTranscriptLine[];
  questions: ListeningQuestion[];
}

export const LISTENING_SECTIONS: ListeningSection[] = bank<ListeningSection>('listening');
