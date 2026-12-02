import type {Track} from './types';
import {g1Units} from './g1/units';

export const g1: Track = {
  id: 'g1',
  name: 'Standard',
  shortName: 'Standard',
  description: 'Core English, step by step: present simple, past simple, V1 · V2 · V3.',
  mode: 'standard',
  goal: {
    title: 'Use present simple and past simple with confidence',
    description: 'Make S + V + O sentences in present and past, and know 24 irregular verbs in all three forms.',
    targets: {words: 120, sentences: 14},
  },
  units: g1Units,
  dailyGoal: {lessons: 1},
  sessionReviewCap: 6,
  reviewSessionCap: 10,
  speechRate: 0.9,
};

export const tracks: Track[] = [g1];
