import {describe, expect, it} from 'vitest';
import {checkWriting, thirdPersonS, wantsAn, type RuleId} from './writingEngine';

const rules = (text: string, minWords?: number): RuleId[] =>
  checkWriting({text, stage: 'A1', ...(minWords !== undefined ? {minWords} : {})}).allFindings.map(f => f.rule);

const CASES: Record<RuleId, {bad: string[]; good: string[]}> = {
  capital_start: {bad: ['my name is Ali.', 'I am Ali. he is my friend.', 'hello!'], good: ['My name is Ali.', 'I am Ali. He is here.', 'Hello!']},
  capital_i: {bad: ['i am Ali.', 'Ali and i are friends.', "i'm a student."], good: ['I am Ali.', "I'm fine.", 'It is in Tashkent.']},
  end_punct: {bad: ['I am Ali', 'She is a student', 'Where is it'], good: ['I am Ali.', 'Is it cold?', 'Stop!']},
  missing_be: {bad: ['I a student.', 'He from Tashkent.', 'She happy.'], good: ['I am Ali.', 'She is a student.', 'I like it a lot.']},
  be_agreement: {bad: ['I is Ali.', 'They is students.', 'He are my brother.'], good: ['I am Ali.', 'They are students.', 'He is my brother.']},
  third_person_s: {bad: ['He like tea.', 'She go to school.', 'It have a garden.'], good: ['He likes tea.', 'Does he like tea?', 'She can swim.']},
  do_does: {bad: ['Do he like tea?', "She don't like tea.", 'Does they play football?'], good: ['Does he like tea?', "They don't like tea.", 'I do it every day.']},
  a_an: {bad: ['It is a apple.', 'I have an car.', 'I waited a hour.'], good: ['It is an hour.', 'She is a university student.', 'He is an engineer.']},
  repeated_word: {bad: ['I like the the cat.', 'She is is happy.', 'We go go home.'], good: ['I like the cat.', 'I had had lunch.', 'She is happy.']},
  word_count: {bad: [], good: []},
};

describe('writing engine rules', () => {
  for (const [rule, {bad, good}] of Object.entries(CASES) as [RuleId, {bad: string[]; good: string[]}][]) {
    if (rule === 'word_count') continue;
    it.each(bad)(`${rule}: flags %s`, text => expect(rules(text)).toContain(rule));
    it.each(good)(`${rule}: accepts %s`, text => expect(rules(text)).not.toContain(rule));
  }

  it.each(['I am.', 'Hi.', 'I am Ali'])('word_count: flags short text %s', text => expect(rules(text, 4)).toContain('word_count'));
  it.each(['I am Ali today.', 'My name is Ali.', 'She is a good student.'])('word_count: accepts %s', text => expect(rules(text, 4)).not.toContain('word_count'));
});

describe('writing engine result', () => {
  it('fixes forms correctly', () => {
    expect(['go', 'watch', 'study', 'play', 'have'].map(thirdPersonS)).toEqual(['goes', 'watches', 'studies', 'plays', 'has']);
    expect(['hour', 'apple', 'university', 'car', 'one'].map(wantsAn)).toEqual([true, true, false, false, false]);
  });

  it('passes the A1 self-introduction except the missing period', () => {
    const r = checkWriting({text: 'I am Ali, and I am a student in Tashkent', stage: 'A1', minWords: 4, maxWords: 20});
    expect(r.allFindings.map(f => f.rule)).toEqual(['end_punct']);
    expect(r.rewrite).toBe('I am Ali, and I am a student in Tashkent.');
  });

  it('rewrites only certain fixes and never an uncertain span', () => {
    const r = checkWriting({text: 'i like the the cat', stage: 'A1', minWords: 10});
    expect(r.allFindings.some(f => f.rule === 'word_count' && !f.certain)).toBe(true);
    expect(r.rewrite).toBe('I like the cat.');
  });

  it('applies several certain fixes together', () => {
    expect(checkWriting({text: 'He like a apple', stage: 'A1'}).rewrite).toBe('He likes an apple.');
  });

  it('shows at most 2 fixes at A1 and 3 at B1', () => {
    const text = 'i is Ali. he like a apple';
    expect(checkWriting({text, stage: 'A1'}).topFixes).toHaveLength(2);
    expect(checkWriting({text, stage: 'B1'}).topFixes).toHaveLength(3);
  });

  it('gives every finding an Uzbek message and outputs no score', () => {
    const r = checkWriting({text: 'i is a hour', stage: 'A1', minWords: 5});
    expect(r.allFindings.length).toBeGreaterThan(0);
    for (const f of r.allFindings) expect(f.messageUz.trim().length).toBeGreaterThan(10);
    expect(Object.keys(r)).not.toEqual(expect.arrayContaining(['score']));
    expect(JSON.stringify(r)).not.toMatch(/"(score|band|overall)"/);
    expect(r.criteria.every(c => typeof c.passed === 'boolean')).toBe(true);
  });

  it('reports strengths for a clean answer', () => {
    const r = checkWriting({text: 'She is a student.', stage: 'A1'});
    expect(r.allFindings).toEqual([]);
    expect(r.strengths.length).toBeGreaterThan(0);
    expect(r.criteria.every(c => c.passed)).toBe(true);
  });
});
