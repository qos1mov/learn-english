import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

const wordId = (en: string) => 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
const verbId = (v1: string) => 'v-' + v1.replace(/\s+/g, '-');

describe('B2 level content', () => {
  it('preserves all existing B2 words, verbs, unit, and lesson IDs', async () => {
    const b2 = await loadLevelContent('b2');
    expect(b2.level).toBe('B2');

    const words = new Set(b2.words.map(w => wordId(w[0])));
    const verbs = new Set(b2.verbs.map(v => verbId(v[0])));
    const unitIds = new Set(b2.units.map(u => u.id));
    const lessonIds = new Set(b2.units.flatMap(u => u.lessons.map(l => l.id)));

    for (const id of [
      'w-environment',
      'w-pollution',
      'w-technology',
      'w-opportunity',
      'w-challenge',
      'w-solution',
      'w-benefit',
      'w-responsibility',
      'w-efficient',
      'w-reliable',
    ]) {
      expect(words.has(id), `Missing legacy word ${id}`).toBe(true);
    }

    for (const id of ['v-achieve', 'v-improve', 'v-protect', 'v-develop']) {
      expect(verbs.has(id), `Missing legacy verb ${id}`).toBe(true);
    }

    expect(unitIds.has('g1-u8')).toBe(true);
    expect(lessonIds.has('g1-u8-l1')).toBe(true);
  });

  it('has a complete B2 syllabus with Uzbek summary', async () => {
    const b2 = await loadLevelContent('b2');
    const grammarText = b2.syllabus.grammar.join(' ').toLowerCase();
    expect(grammarText).toContain('conditional');
    expect(grammarText).toContain('passive');
    expect(grammarText).toContain('reported speech');
    expect(grammarText).toContain('deduction');
    expect(grammarText).toContain('linking');

    expect(b2.syllabus.vocabularyTopics).toEqual(
      expect.arrayContaining(['environment', 'technology', 'media', 'society', 'global issues']),
    );
    expect(b2.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(b2.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);
  });

  it('has expanded units with Uzbek explanations, formulas, and 8-12 exercises per lesson', async () => {
    const b2 = await loadLevelContent('b2');
    expect(b2.units.length).toBeGreaterThanOrEqual(3);

    for (const w of b2.words) {
      expect(w[1].trim().length, `Missing Uzbek hint for word ${w[0]}`).toBeGreaterThan(0);
    }
    for (const v of b2.verbs) {
      expect(v[1].trim().length, `Missing Uzbek hint for verb ${v[0]}`).toBeGreaterThan(0);
    }

    for (const unit of b2.units) {
      expect(unit.explanationUz?.trim().length, `Missing explanationUz on unit ${unit.id}`).toBeGreaterThan(10);
      expect(unit.lessons.length).toBeGreaterThanOrEqual(1);
      for (const lesson of unit.lessons) {
        expect(lesson.formula, `Missing formula on lesson ${lesson.id}`).toBeDefined();
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
        expect(lesson.exercises.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('validates B2 reading, listening, speaking, writing, and exam tasks', async () => {
    const b2 = await loadLevelContent('b2');

    // Reading
    expect(b2.reading.length).toBeGreaterThanOrEqual(2);
    for (const task of b2.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(3);
      for (const q of task.questions) {
        const para = paraMap.get(q.evidenceParagraphId);
        expect(para).toBeDefined();
        expect(para!.includes(q.evidenceQuote), `Quote not found: ${q.evidenceQuote}`).toBe(true);
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
      }
    }

    // Listening
    expect(b2.listening.length).toBeGreaterThanOrEqual(2);
    for (const task of b2.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(4);
      expect(task.questions.length).toBeGreaterThanOrEqual(3);
      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
      }
    }

    // Speaking (Part 2 & Part 3)
    const parts = new Set(b2.speaking.map(s => s.part));
    expect(parts.has(2)).toBe(true);
    expect(parts.has(3)).toBe(true);
    for (const task of b2.speaking) {
      expect(task.tipUz.trim().length).toBeGreaterThan(10);
      expect(task.sampleAnswer.trim().length).toBeGreaterThan(40);
    }

    // Writing (IELTS Task 2)
    expect(b2.writing.length).toBeGreaterThanOrEqual(2);
    for (const task of b2.writing) {
      expect(task.minWords).toBeGreaterThanOrEqual(250);
      expect(task.tipUz.trim().length).toBeGreaterThan(10);
      expect(task.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }

    // Exam
    expect(b2.exam.passMark).toBe(80);
    expect(b2.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(b2.exam.questions.length).toBeLessThanOrEqual(8);
    for (const q of b2.exam.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});
