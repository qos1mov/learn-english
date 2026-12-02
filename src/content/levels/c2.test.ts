import {describe, expect, it} from 'vitest';
import {loadLevelContent} from '../levelSchema';

describe('C2 level content (IELTS Band 9)', () => {
  it('preserves existing C2 words, verbs, unit g1-u10, and lesson g1-u10-l1', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.level).toBe('C2');

    const wordSet = new Set(c2.words.map(w => w[0]));
    for (const originalWord of [
      'ubiquitous',
      'paradigm',
      'ramification',
      'unprecedented',
      'quintessential',
      'ambiguity',
      'empirical',
      'catalyst',
    ]) {
      expect(wordSet.has(originalWord), `Missing original C2 word: ${originalWord}`).toBe(true);
    }

    const verbSet = new Set(c2.verbs.map(v => v[0]));
    for (const originalVerb of ['mitigate', 'exacerbate', 'corroborate', 'advocate', 'facilitate']) {
      expect(verbSet.has(originalVerb), `Missing original C2 verb: ${originalVerb}`).toBe(true);
    }

    const u10 = c2.units.find(u => u.id === 'g1-u10');
    expect(u10).toBeDefined();
    expect(u10!.lessons.some(l => l.id === 'g1-u10-l1')).toBe(true);
  });

  it('has a complete C2 syllabus with Uzbek summary', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.syllabus.grammar.length).toBeGreaterThanOrEqual(4);
    expect(c2.syllabus.vocabularyTopics.length).toBeGreaterThanOrEqual(3);
    expect(c2.syllabus.skills).toEqual(['reading', 'listening', 'speaking', 'writing']);
    expect(c2.syllabus.summaryUz?.trim().length).toBeGreaterThan(20);
  });

  it('has expanded C2 units with formulas, Uzbek explanations, and valid exercises', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.units.length).toBeGreaterThanOrEqual(3);

    for (const unit of c2.units) {
      expect(unit.explanationUz?.trim().length, `${unit.id} missing explanationUz`).toBeGreaterThan(10);
      expect(unit.lessons.length).toBeGreaterThanOrEqual(1);
      for (const lesson of unit.lessons) {
        expect(lesson.formula, `${lesson.id} missing formula`).toBeDefined();
        expect(lesson.formula!.examples.length).toBeGreaterThanOrEqual(2);
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
        expect(lesson.exercises.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('validates C2 reading passages, exact evidence quotes, and Uzbek explanations', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.reading.length).toBeGreaterThanOrEqual(2);

    for (const task of c2.reading) {
      const paraMap = new Map(task.paragraphs.map(p => [p.id, p.text]));
      expect(task.questions.length).toBeGreaterThanOrEqual(3);

      for (const q of task.questions) {
        const para = paraMap.get(q.evidenceParagraphId);
        expect(para, `${task.id}/${q.id} missing paragraph ${q.evidenceParagraphId}`).toBeDefined();
        expect(para!.includes(q.evidenceQuote), `${task.id}/${q.id} quote mismatch`).toBe(true);
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
        if (q.type === 'mcq' || q.type === 'tfng') {
          expect(q.options).toContain(q.answer);
        }
      }
    }
  });

  it('validates C2 listening transcripts, line indices, and Uzbek explanations', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.listening.length).toBeGreaterThanOrEqual(2);

    for (const task of c2.listening) {
      expect(task.transcript.length).toBeGreaterThanOrEqual(4);
      expect(task.questions.length).toBeGreaterThanOrEqual(2);

      for (const q of task.questions) {
        expect(q.transcriptLineIndex).toBeGreaterThanOrEqual(0);
        expect(q.transcriptLineIndex).toBeLessThan(task.transcript.length);
        expect(q.explanationUz.trim().length).toBeGreaterThan(10);
        if (q.type === 'mcq') {
          expect(q.options).toContain(q.answer);
        }
      }
    }
  });

  it('validates C2 speaking Part 3 prompts and writing synthesis tasks', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.speaking.length).toBeGreaterThanOrEqual(2);
    for (const sp of c2.speaking) {
      expect(sp.part).toBe(3);
      expect(sp.tipUz.trim().length).toBeGreaterThan(15);
      expect(sp.sampleAnswer.trim().length).toBeGreaterThan(60);
    }

    expect(c2.writing.length).toBeGreaterThanOrEqual(2);
    for (const wr of c2.writing) {
      expect(wr.minWords).toBeGreaterThanOrEqual(250);
      expect(wr.tipUz.trim().length).toBeGreaterThan(15);
      expect(wr.sampleOutlineUz.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('validates C2 exam passMark, answer keys, skill coverage, and Uzbek explanations', async () => {
    const c2 = await loadLevelContent('c2');
    expect(c2.exam.passMark).toBe(80);
    expect(c2.exam.questions.length).toBeGreaterThanOrEqual(6);
    expect(c2.exam.questions.length).toBeLessThanOrEqual(8);

    const skills = new Set(c2.exam.questions.map(q => q.skill));
    expect(skills).toEqual(new Set(['grammar', 'vocab', 'reading', 'listening']));

    for (const q of c2.exam.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanationUz.trim().length).toBeGreaterThan(10);
    }
  });
});
