/** Shared types for the server-side AI feedback API. Never imported by browser code. */

export type WritingTask = 'task1' | 'task2';

export interface WritingInput {
  task: WritingTask;
  prompt: string;
  essay: string;
}

export interface FeedbackIssue {
  quote: string;
  problem: string;
  fix: string;
}

export interface CriterionFeedback {
  /** 0–9 in steps of 0.5. An estimate, never an official IELTS band. */
  band: number;
  summary: string;
  /** The same summary in Uzbek. */
  summaryUz: string;
  issues: FeedbackIssue[];
}

export type CriterionKey = 'taskResponse' | 'coherence' | 'lexical' | 'grammar';
export const CRITERIA: readonly CriterionKey[] = ['taskResponse', 'coherence', 'lexical', 'grammar'];

export interface WritingFeedback {
  criteria: Record<CriterionKey, CriterionFeedback>;
  /** Mean of the four criteria, rounded to the nearest 0.5 (computed on the server, not trusted from the model). */
  overall: number;
  nextSteps: string[];
  model: string;
  estimate: true;
}

/** What a provider must do. Ollama Cloud is the first implementation; tests use a fake. */
export interface AiProvider {
  readonly name: string;
  writingFeedback(input: WritingInput, signal?: AbortSignal): Promise<WritingFeedback>;
}

/** Provider failures, mapped to HTTP statuses by the route. Messages never contain upstream bodies or keys. */
export class AiError extends Error {
  constructor(
    readonly code: 'ai_not_configured' | 'ai_unavailable' | 'ai_timeout' | 'ai_invalid_response',
    readonly status: number,
  ) {
    super(code);
    this.name = 'AiError';
  }
}
