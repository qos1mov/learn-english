import {bank} from './store';
import type {SpeakingPart} from '../lib/speaking';

/**
 * Curated practice prompts for IELTS Speaking Parts 1, 2 and 3.
 * Written for this app; not official IELTS material.
 */
export interface SpeakingPrompt {
  id: string;
  part: SpeakingPart;
  topic: string;
  question: string;
  /** Part 2 cue card bullet points. */
  cueBullets?: string[];
  band9Phrases: string[];
  tipUz: string;
}

export const SPEAKING_PROMPTS: SpeakingPrompt[] = bank<SpeakingPrompt>('speaking');
