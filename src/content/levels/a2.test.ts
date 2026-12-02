import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

describe('A2 level content', () => {
  it('preserves existing unit IDs and adds new A2 units with Uzbek explanations', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.level).toBe('A2');

    const unitIds = a2.units.map(u => u.id);
    expect(unitIds).toContain('g1-u3');
    expect(unitIds).toContain('g1-u4');
    expect(unitIds).toContain('g1-u5');
    expect(unitIds).toContain('g1-a2-u4');
    expect(unitIds).toContain('g1-a2-u5');

    for (const id of ['g1-a2-u4', 'g1-a2-u5']) {
      const unit = a2.units.find(u => u.id === id);
      expect(unit?.explanationUz?.trim().length).toBeGreaterThan(10);
      for (const lesson of unit!.lessons) {
        expect(lesson.formula).toBeDefined();
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
        expect(lesson.exercises.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('has a complete A2 syllabus with Uzbek summary', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.syllabus.grammar.length).toBeGreaterThanOrEqual(6);
    expect(a2.syllabus.vocabularyTopics.length).toBeGreaterThanOrEqual(4);
    expect(a2.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(a2.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);
  });

  it('validates reading passages, exact evidenceQuote substrings, and Uzbek explanations', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.reading.length).toBeGreaterThanOrEqual(1);

    for (const task of a2.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of task.questions) {
        const paraText = paraMap.get(q.evidenceParagraphId);
        expect(paraText, `${task.id}/${q.id} missing paragraph`).toBeDefined();
        expect(paraText!.includes(q.evidenceQuote), `${task.id}/${q.id} quote not found`).toBe(true);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(5);
      }
    }
  });

  it('validates listening dialogues, transcriptLineIndex bounds, and Uzbek explanations', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.listening.length).toBeGreaterThanOrEqual(1);

    for (const task of a2.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(3);
      expect(task.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
        expect(q.explanationUz.trim().length).toBeGreaterThan(5);
      }
    }
  });

  it('validates speaking and writing prompts with Uzbek tips', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.speaking.length).toBeGreaterThanOrEqual(2);
    for (const s of a2.speaking) {
      expect([1, 2]).toContain(s.part);
      expect(s.tipUz.trim().length).toBeGreaterThan(10);
      expect(s.sampleAnswer.trim().length).toBeGreaterThan(20);
    }

    expect(a2.writing.length).toBeGreaterThanOrEqual(2);
    for (const w of a2.writing) {
      expect(w.minWords).toBeGreaterThanOrEqual(40);
      expect(w.tipUz.trim().length).toBeGreaterThan(10);
      expect(w.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('validates A2 exam passMark, answer keys, and Uzbek explanations', async () => {
    const a2 = await loadLevelContent('a2');
    expect(a2.exam.passMark).toBe(80);
    expect(a2.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(a2.exam.questions.length).toBeLessThanOrEqual(8);

    for (const q of a2.exam.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});
