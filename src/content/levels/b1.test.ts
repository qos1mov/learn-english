import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

const wordId = (en: string) => 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
const verbId = (v1: string) => 'v-' + v1.replace(/\s+/g, '-');

describe('B1 level content', () => {
  it('preserves all existing B1 words, verbs, units, and lesson IDs', async () => {
    const b1 = await loadLevelContent('b1');
    expect(b1.level).toBe('B1');

    const words = new Set(b1.words.map(w => wordId(w[0])));
    for (const id of [
      'w-tomorrow',
      'w-future',
      'w-advice',
      'w-habit',
      'w-decision',
      'w-experience',
      'w-journey',
      'w-healthy',
      'w-important',
      'w-already',
    ]) {
      expect(words.has(id), `Missing preserved word ${id}`).toBe(true);
    }

    const verbs = new Set(b1.verbs.map(v => verbId(v[0])));
    expect(verbs.has('v-do')).toBe(true);

    const unitIds = b1.units.map(u => u.id);
    expect(unitIds).toContain('g1-u6');
    expect(unitIds).toContain('g1-u7');

    const lessonIds = b1.units.flatMap(u => u.lessons.map(l => l.id));
    expect(lessonIds).toContain('g1-u6-l1');
    expect(lessonIds).toContain('g1-u7-l1');
  });

  it('has a complete B1 syllabus with Uzbek summary and expanded units with formulas', async () => {
    const b1 = await loadLevelContent('b1');

    expect(b1.syllabus.grammar.length).toBeGreaterThanOrEqual(5);
    expect(b1.syllabus.vocabularyTopics.length).toBeGreaterThanOrEqual(4);
    expect(b1.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(b1.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);

    const newUnits = b1.units.filter(u => u.id.startsWith('g1-b1-'));
    expect(newUnits.length).toBeGreaterThanOrEqual(1);
    for (const unit of newUnits) {
      expect(unit.explanationUz?.trim().length).toBeGreaterThan(10);
      expect(unit.lessons.length).toBeGreaterThanOrEqual(1);
      for (const lesson of unit.lessons) {
        expect(lesson.formula).toBeDefined();
        expect(lesson.formula!.examples.length).toBeGreaterThanOrEqual(2);
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('validates reading passages, evidence quotes, and Uzbek explanations', async () => {
    const b1 = await loadLevelContent('b1');
    expect(b1.reading.length).toBeGreaterThanOrEqual(1);

    for (const task of b1.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(3);
      for (const q of task.questions) {
        const para = paraMap.get(q.evidenceParagraphId);
        expect(para, `${task.id} missing paragraph ${q.evidenceParagraphId}`).toBeDefined();
        expect(para!.includes(q.evidenceQuote), `${task.id} ${q.id} quote not found verbatim`).toBe(true);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('validates listening transcripts, line indices, answers, and Uzbek explanations', async () => {
    const b1 = await loadLevelContent('b1');
    expect(b1.listening.length).toBeGreaterThanOrEqual(1);

    for (const task of b1.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(4);
      expect(task.questions.length).toBeGreaterThanOrEqual(3);
      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('validates speaking prompts, writing tasks, and the B1 exam', async () => {
    const b1 = await loadLevelContent('b1');

    expect(b1.speaking.length).toBeGreaterThanOrEqual(2);
    expect(b1.speaking.some(s => s.part === 1)).toBe(true);
    expect(b1.speaking.some(s => s.part === 2)).toBe(true);
    for (const s of b1.speaking) {
      expect(s.tipUz.trim().length).toBeGreaterThan(10);
      expect(s.sampleAnswer.trim().length).toBeGreaterThan(20);
    }

    expect(b1.writing.length).toBeGreaterThanOrEqual(2);
    for (const w of b1.writing) {
      expect(w.minWords).toBeGreaterThanOrEqual(80);
      expect(w.tipUz.trim().length).toBeGreaterThan(10);
      expect(w.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }

    expect(b1.exam.passMark).toBe(80);
    expect(b1.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(b1.exam.questions.length).toBeLessThanOrEqual(8);
    for (const q of b1.exam.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});
