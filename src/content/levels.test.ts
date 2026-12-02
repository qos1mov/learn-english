import {describe, expect, it} from 'vitest';
import {LEVEL_IDS, loadLevelContent} from './levelSchema';

const wordId = (en: string) => 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
const verbId = (v1: string) => 'v-' + v1.replace(/\s+/g, '-');

describe('CEFR level files (a1..c2)', () => {
  it('have no duplicate word, verb, unit, or lesson IDs across levels', async () => {
    const levels = await Promise.all(LEVEL_IDS.map(loadLevelContent));
    const words = new Set<string>();
    const verbs = new Set<string>();
    const units = new Set<string>();
    const lessons = new Set<string>();

    for (const lvl of levels) {
      for (const w of lvl.words) {
        const id = wordId(w[0]);
        expect(words.has(id), `Duplicate word ${id} in ${lvl.level}`).toBe(false);
        words.add(id);
      }
      for (const v of lvl.verbs) {
        const id = verbId(v[0]);
        expect(verbs.has(id), `Duplicate verb ${id} in ${lvl.level}`).toBe(false);
        verbs.add(id);
      }
      for (const u of lvl.units) {
        expect(units.has(u.id), `Duplicate unit ${u.id}`).toBe(false);
        units.add(u.id);
        for (const l of u.lessons) {
          expect(lessons.has(l.id), `Duplicate lesson ${l.id}`).toBe(false);
          lessons.add(l.id);
        }
      }
    }
  });

  it('validate reading evidence quotes, listening line indices, and exam answer keys', async () => {
    const levels = await Promise.all(LEVEL_IDS.map(loadLevelContent));
    for (const lvl of levels) {
      expect(lvl.exam.passMark).toBe(80);
      for (const r of lvl.reading) {
        const paraMap = new Map(r.paragraphs.map(p => [p.id, p.text]));
        for (const q of r.questions) {
          const text = paraMap.get(q.evidenceParagraphId);
          expect(text, `${lvl.level} reading ${r.id} missing paragraph ${q.evidenceParagraphId}`).toBeDefined();
          expect(text!.includes(q.evidenceQuote), `${lvl.level} reading ${r.id} missing quote "${q.evidenceQuote}"`).toBe(true);
        }
      }
      for (const l of lvl.listening) {
        for (const q of l.questions) {
          expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
          expect(q.transcriptLineIndex).toBeLessThan(l.transcript.length);
        }
      }
      for (const eq of lvl.exam.questions) {
        expect(eq.correctIndex).toBeGreaterThanOrEqual(0);
        expect(eq.correctIndex).toBeLessThan(eq.options.length);
        expect(eq.explanationUz.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
