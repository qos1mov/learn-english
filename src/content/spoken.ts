/**
 * Every text the app can say out loud, in one list. `npm run audio` turns each
 * into a natural Kokoro clip; the app plays the clip when it has one. Add a
 * new kind of spoken text here, or it falls back to the phone's voice.
 */
import {words} from './words';
import {verbs} from './verbs';
import {tracks} from './tracks';
import {TENSES} from './tenses';
import {labChunks} from './labData';
import {normalize} from '../lib/clipKey';
import {STAGE_A, STAGE_B} from './placementTest';
import a1 from './levels/a1.json';
import a2 from './levels/a2.json';
import b1 from './levels/b1.json';
import b2 from './levels/b2.json';
import c1 from './levels/c1.json';
import c2 from './levels/c2.json';

type LevelListening = {listening?: {transcript: {text: string}[]}[]};
/** Level listening dialogues (exam screen): every line gets its own clip. */
const LEVEL_LISTENING = [a1, a2, b1, b2, c1, c2] as unknown as LevelListening[];

export function spokenTexts(): string[] {
  const out: string[] = [];
  for (const w of words) {
    out.push(w.en);
    if (w.example) out.push(w.example);
  }
  for (const v of verbs) out.push(v.v1, v.v2, v.v3);
  for (const track of tracks) {
    for (const unit of track.units) {
      for (const lesson of unit.lessons) {
        if (lesson.formula) out.push(...lesson.formula.examples);
        for (const ex of lesson.exercises) {
          if (ex.type === 'build-sentence') out.push(ex.answer.join(' '));
          if (ex.type === 'listen-sentence') out.push(ex.sentence);
        }
      }
    }
  }
  for (const tense of TENSES) for (const f of Object.values(tense.forms)) out.push(...f.examples);
  out.push(...labChunks());
  for (const q of [...STAGE_A, ...STAGE_B]) if (q.audioText) out.push(q.audioText);
  for (const lv of LEVEL_LISTENING) for (const t of lv.listening ?? []) for (const line of t.transcript) out.push(line.text);
  for (const lv of LEVEL_LISTENING as unknown as {pronunciation?: {items: string[]; check: {audioText: string}}[]}[])
    for (const dr of lv.pronunciation ?? []) out.push(...dr.items, dr.check.audioText);
  // One clip per distinct normalised text.
  const seen = new Map<string, string>();
  for (const t of out) {
    const k = normalize(t);
    if (k && !seen.has(k)) seen.set(k, t);
  }
  return [...seen.values()];
}

/** What a session will say, for warming its clips when it starts. */
export function spokenForExercises(exercises: {type: string; itemId?: string; verbId?: string; sentence?: string; answer?: unknown}[], lookup: (id: string) => {text: string} | undefined): string[] {
  const out: string[] = [];
  for (const ex of exercises) {
    const id = ex.itemId ?? ex.verbId;
    if (id) {
      const item = lookup(id);
      if (item) out.push(item.text);
    }
    if (ex.type === 'listen-sentence' && ex.sentence) out.push(ex.sentence);
    if (ex.type === 'build-sentence' && Array.isArray(ex.answer)) out.push(ex.answer.join(' '));
  }
  return out;
}
