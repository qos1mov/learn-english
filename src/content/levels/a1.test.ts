import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

const wordId = (en: string) => 'w-' + en.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
const verbId = (v1: string) => 'v-' + v1.replace(/\s+/g, '-');

describe('A1 level content (a1.json)', () => {
  it('has complete syllabus with Uzbek summary', async () => {
    const a1 = await loadLevelContent('a1');
    expect(a1.level).toBe('A1');
    expect(a1.syllabus.grammar.length).toBeGreaterThanOrEqual(5);
    expect(a1.syllabus.vocabularyTopics.length).toBeGreaterThanOrEqual(5);
    expect(a1.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(a1.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);
  });

  it('keeps legacy unit/lesson IDs intact and adds expanded A1 units', async () => {
    const a1 = await loadLevelContent('a1');
    const unitIds = a1.units.map(u => u.id);
    const lessonIds = a1.units.flatMap(u => u.lessons.map(l => l.id));

    expect(unitIds).toContain('g1-u1');
    expect(unitIds).toContain('g1-u2');
    expect(unitIds).toContain('g1-a1-u3');
    expect(unitIds).toContain('g1-a1-u4');

    expect(lessonIds).toContain('g1-qc-1');
    expect(lessonIds).toContain('g1-f-1');
    expect(lessonIds).toContain('g1-f-2');
    expect(lessonIds).toContain('g1-f-3');

    const itemIds = new Set([
      ...a1.words.map(w => wordId(w[0])),
      ...a1.verbs.map(v => verbId(v[0])),
    ]);

    for (const unit of a1.units) {
      expect(unit.explanationUz?.trim().length, `Missing explanationUz on ${unit.id}`).toBeGreaterThan(0);
      for (const lesson of unit.lessons) {
        expect(lesson.formula, `Missing formula on ${lesson.id}`).toBeDefined();
        for (const id of lesson.newItems) {
          expect(itemIds.has(id), `Unknown newItem ${id} in ${lesson.id}`).toBe(true);
        }
      }
    }
  });

  it('has valid reading passages with exact evidence quotes and Uzbek explanations', async () => {
    const a1 = await loadLevelContent('a1');
    expect(a1.reading.length).toBeGreaterThanOrEqual(1);

    for (const task of a1.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of task.questions) {
        const text = paraMap.get(q.evidenceParagraphId);
        expect(text, `Missing paragraph ${q.evidenceParagraphId} in ${task.id}`).toBeDefined();
        expect(text!.includes(q.evidenceQuote), `Missing quote "${q.evidenceQuote}" in ${q.id}`).toBe(true);
        if (q.options) expect(q.options).toContain(q.answer);
        expect(q.explanationUz.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has valid listening dialogues, speaking prompts, and writing tasks', async () => {
    const a1 = await loadLevelContent('a1');
    expect(a1.listening.length).toBeGreaterThanOrEqual(1);
    for (const task of a1.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(4);
      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        if (q.options) expect(q.options).toContain(q.answer);
        expect(q.explanationUz.trim().length).toBeGreaterThan(0);
      }
    }

    expect(a1.speaking.length).toBeGreaterThanOrEqual(2);
    for (const s of a1.speaking) {
      expect(s.part).toBe(1);
      expect(s.tipUz.trim().length).toBeGreaterThan(0);
      expect(s.sampleAnswer.trim().length).toBeGreaterThan(0);
    }

    expect(a1.writing.length).toBeGreaterThanOrEqual(1);
    for (const w of a1.writing) {
      expect(w.minWords).toBeGreaterThan(0);
      expect(w.tipUz.trim().length).toBeGreaterThan(0);
      expect(w.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('has a valid A1 exam covering all four skills', async () => {
    const a1 = await loadLevelContent('a1');
    expect(a1.exam.passMark).toBe(80);
    expect(a1.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(a1.exam.questions.length).toBeLessThanOrEqual(8);

    const skills = new Set(a1.exam.questions.map(q => q.skill));
    expect(skills).toEqual(new Set(['grammar', 'vocab', 'reading', 'listening']));

    for (const q of a1.exam.questions) {
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(0);
    }
  });
});
