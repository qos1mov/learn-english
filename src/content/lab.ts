import {bank, constant} from './store';
import type {TrackId} from './types';

/**
 * Extra facts the Tenses lab needs about the shared words and verbs: which
 * objects a verb can take, how a word sounds as an object ("an apple",
 * "to school"), and whether a time word is past or present. Kept here as a
 * patch map, so words.ts and verbs.ts stay as they are.
 */
export type WordTag =
  | 'food'
  | 'meal'
  | 'drink'
  | 'sport'
  | 'toy'
  | 'media'
  | 'reading'
  | 'work'
  | 'place'
  | 'chore'
  | 'body'
  | 'person'
  | 'animal'
  | 'thing'
  | 'vehicle';

export type TimeOf = 'present' | 'past' | 'any';

export interface LabObject {
  /** Word id in words.ts. */
  id: string;
  tags: WordTag[];
  /** How it is said after a verb. Default: the word itself. */
  asObject?: string;
}

export interface LabVerb {
  /** Verb id in verbs.ts. */
  id: string;
  takes?: WordTag[];
  /** Makes sense without an object ("I sleep", "We run"). */
  noObject?: true;
  /** Overrides the he/she/it form when the spelling rule doesn't fit. */
  s?: string;
}

export interface LabTime {
  id: string;
  timeOf: TimeOf;
  /** Frequency adverbs go between the subject and the verb: "I usually eat". */
  mid?: true;
}

export const LAB_OBJECTS: LabObject[] = bank<LabObject>('lab-objects');

export const LAB_VERBS: LabVerb[] = bank<LabVerb>('lab-verbs');

export const LAB_TIMES: LabTime[] = bank<LabTime>('lab-times');

/** Subjects that are always there, learned or not. */
export const PRONOUNS = constant<readonly ['I', 'you', 'he', 'she', 'we', 'they']>('PRONOUNS');

/** Family words that become "my mother" etc. as a subject once learned. */
export const FAMILY_SUBJECTS: {id: string; text: string}[] = bank<{id: string; text: string}>('lab-family');

/** Example names as subjects (third person, like he / she). */
export const NAME_SUBJECTS: Record<TrackId, string[]> = constant<Record<TrackId, string[]>>('NAME_SUBJECTS');
