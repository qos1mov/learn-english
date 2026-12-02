import rawTrack from './levels/track.json';
import a1 from './levels/a1.json';
import a2 from './levels/a2.json';
import b1 from './levels/b1.json';
import b2 from './levels/b2.json';
import c1 from './levels/c1.json';
import c2 from './levels/c2.json';
import {build, card, form, formula, gap, hear, listen, pick, typeIt} from './helpers';
import type {LevelContent, RawCurriculum, RawEx, RawWord, RawVerb} from './levelSchema';
import type {Exercise, Track, Unit, Verb, Word} from './types';

export type {RawCurriculum};

const LEVEL_FILES = [a1, a2, b1, b2, c1, c2] as unknown as LevelContent[];

const rawCurriculum: RawCurriculum = {
  track: rawTrack as RawCurriculum['track'],
  words: LEVEL_FILES.flatMap(l => l.words) as RawWord[],
  verbs: LEVEL_FILES.flatMap(l => l.verbs) as RawVerb[],
  units: LEVEL_FILES.flatMap(l => l.units),
};

function compileExercise(e: RawEx): Exercise {
  switch (e[0]) {
    case 'pick': return pick(e[1]);
    case 'listen': return listen(e[1]);
    case 'type': return typeIt(e[1]);
    case 'card': return card(e[1]);
    case 'verb': return form(e[1], e[2]);
    case 'build': return build(e[1], e[2]);
    case 'gap': return gap(e[1], e[2], e[3], e[4]);
    case 'hear': return hear(e[1], e[2], e[3], e[4]);
  }
}

/** Inflects a regular English verb into its past / past-participle form. */
export function regularPast(v1: string): string {
  if (v1.endsWith('e')) return v1 + 'd';
  if (/[^aeiou]y$/i.test(v1)) return v1.slice(0, -1) + 'ied';
  if (v1.endsWith('c')) return v1 + 'ked';
  return v1 + 'ed';
}

export function compileCurriculum(raw: RawCurriculum): {words: Word[]; verbs: Verb[]; track: Track} {
  const words: Word[] = raw.words.map(([en, uz, picture, role, example, audio]) => ({
    id: 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-'),
    en,
    hint: {uz},
    picture: picture ?? undefined,
    role: role ?? undefined,
    example: example ?? undefined,
    audio: audio ?? undefined,
  }));

  const verbs: Verb[] = raw.verbs.map(r => {
    const id = 'v-' + r[0].replace(/\s+/g, '-');
    if (r[2] === 'r') {
      const v2 = r[3] ?? regularPast(r[0]);
      return {id, v1: r[0], v2, v3: v2, kind: 'regular', hint: {uz: r[1]}, picture: r[4] ?? undefined};
    }
    return {id, v1: r[0], v2: r[3], v3: r[4], kind: 'irregular', hint: {uz: r[1]}, picture: r[5] ?? undefined};
  });

  const units: Unit[] = raw.units.map(u => ({
    id: u.id,
    title: u.title,
    role: u.role,
    level: u.level,
    description: u.description,
    status: u.status,
    lessons: u.lessons.map(l => ({
      id: l.id,
      title: l.title,
      minutes: l.minutes,
      newItems: l.newItems,
      sentenceGoal: l.sentenceGoal,
      formula: l.formula
        ? formula(l.formula.title, l.formula.parts, l.formula.examples, {
            rows: l.formula.rows,
            joiner: l.formula.joiner,
            note: l.formula.note,
          })
        : undefined,
      exercises: l.exercises.map(compileExercise),
    })),
  }));

  return {words, verbs, track: {...raw.track, units}};
}

export const compiled = compileCurriculum(rawCurriculum as unknown as RawCurriculum);
