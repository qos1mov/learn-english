import './with-snapshot';
// Course-wide content banks that are not tied to one level. Seed and parity both read this list.
import {ADAPTIVE_BANDS, PLACEMENT_VERSION, STAGE_A, STAGE_B, STAGE_C} from '../src/content/placementTest';
import {READING_PASSAGES} from '../src/content/readingPassages';
import {LISTENING_SECTIONS} from '../src/content/listeningTests';
import {WRITING_TASKS} from '../src/content/writingTasks';
import {SPEAKING_PROMPTS} from '../src/content/speakingPrompts';
import {FAMILY_SUBJECTS, LAB_OBJECTS, LAB_TIMES, LAB_VERBS, NAME_SUBJECTS, PRONOUNS} from '../src/content/lab';
import {FORM_NAMES, SLOT_LABELS, TENSES} from '../src/content/tenses';

/** Banks of items that each carry a unique id; array order is kept as ord. */
export const ID_BANKS: Record<string, readonly unknown[]> = {
  'placement-a': STAGE_A,
  'placement-b': STAGE_B,
  'placement-c': STAGE_C,
  reading: READING_PASSAGES,
  listening: LISTENING_SECTIONS,
  writing: WRITING_TASKS,
  speaking: SPEAKING_PROMPTS,
  'lab-objects': LAB_OBJECTS,
  'lab-verbs': LAB_VERBS,
  'lab-times': LAB_TIMES,
  'lab-family': FAMILY_SUBJECTS,
  tenses: TENSES,
};

/** Named values stored in the 'constants' bank as {id, value}. */
export const CONSTANTS: Record<string, unknown> = {
  PLACEMENT_VERSION,
  ADAPTIVE_BANDS,
  PRONOUNS,
  NAME_SUBJECTS,
  FORM_NAMES,
  SLOT_LABELS,
};
