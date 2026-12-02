import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

const wordId = (en: string) => 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
const verbId = (v1: string) => 'v-' + v1.replace(/\s+/g, '-');

describe('C1 level content', () => {
  it('preserves existing C1 words, verbs, unit, and lesson IDs', async () => {
    const c1 = await loadLevelContent('c1');
    expect(c1.level).toBe('C1');

    const wIds = new Set(c1.words.map(w => wordId(w[0])));
    const vIds = new Set(c1.verbs.map(v => verbId(v[0])));
    const uIds = new Set(c1.units.map(u => u.id));
    const lIds = new Set(c1.units.flatMap(u => u.lessons.map(l => l.id)));

    for (const id of [
      'w-significant',
      'w-evidence',
      'w-consequently',
      'w-nevertheless',
      'w-albeit',
      'w-infrastructure',
      'w-phenomenon',
      'w-perspective',
      'w-sustainable',
      'w-comprehensive',
    ]) {
      expect(wIds.has(id), `Missing legacy word ${id}`).toBe(true);
    }

    for (const id of ['v-analyze', 'v-demonstrate', 'v-implement']) {
      expect(vIds.has(id), `Missing legacy verb ${id}`).toBe(true);
    }

    expect(uIds.has('g1-u9')).toBe(true);
    expect(lIds.has('g1-u9-l1')).toBe(true);
  });

  it('has complete syllabus and Uzbek unit explanations', async () => {
    const c1 = await loadLevelContent('c1');
    expect(c1.syllabus.grammar.length).toBeGreaterThanOrEqual(5);
    expect(c1.syllabus.vocabularyTopics.length).toBeGreaterThanOrEqual(5);
    expect(c1.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(c1.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);

    expect(c1.units.length).toBeGreaterThanOrEqual(2);
    for (const u of c1.units) {
      expect(u.explanationUz?.trim().length).toBeGreaterThan(10);
      for (const l of u.lessons) {
        expect(l.formula).toBeDefined();
        expect(l.exercises.length).toBeGreaterThanOrEqual(8);
        expect(l.exercises.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('validates reading evidence quotes, answer keys, and Uzbek explanations', async () => {
    const c1 = await loadLevelContent('c1');
    expect(c1.reading.length).toBeGreaterThanOrEqual(1);

    for (const task of c1.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(3);

      for (const q of task.questions) {
        const para = paraMap.get(q.evidenceParagraphId);
        expect(para, `${task.id} missing paragraph ${q.evidenceParagraphId}`).toBeDefined();
        expect(para!.includes(q.evidenceQuote), `${task.id} ${q.id} quote not found`).toBe(true);
        if (q.options) {
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('validates listening transcript indices, answer keys, and Uzbek explanations', async () => {
    const c1 = await loadLevelContent('c1');
    expect(c1.listening.length).toBeGreaterThanOrEqual(1);

    for (const task of c1.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(3);
      expect(task.questions.length).toBeGreaterThanOrEqual(3);

      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        if (q.options) {
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('validates speaking, writing, and exam tasks with Uzbek support', async () => {
    const c1 = await loadLevelContent('c1');

    expect(c1.speaking.length).toBeGreaterThanOrEqual(2);
    for (const s of c1.speaking) {
      expect([2, 3]).toContain(s.part);
      expect(s.tipUz.trim().length).toBeGreaterThan(10);
      expect(s.sampleAnswer.trim().length).toBeGreaterThan(30);
    }

    expect(c1.writing.length).toBeGreaterThanOrEqual(2);
    for (const w of c1.writing) {
      expect(w.minWords).toBeGreaterThanOrEqual(150);
      expect(w.tipUz.trim().length).toBeGreaterThan(10);
      expect(w.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }

    expect(c1.exam.passMark).toBe(80);
    expect(c1.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(c1.exam.questions.length).toBeLessThanOrEqual(8);
    for (const eq of c1.exam.questions) {
      expect(eq.correctIndex).toBeGreaterThanOrEqual(0);
      expect(eq.correctIndex).toBeLessThan(eq.options.length);
      expect(new Set(eq.options).size).toBe(eq.options.length);
      expect(eq.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});
