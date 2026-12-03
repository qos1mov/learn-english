import {describe, expect, it} from 'vitest';
import {agreementIssues, answerKeyIssues, baseVerbSet, duplicateExamples, englishTexts, fillGap} from './qa';
import {verbs} from './index';
import a1 from './levels/a1.json';
import a2 from './levels/a2.json';
import b1 from './levels/b1.json';
import b2 from './levels/b2.json';
import c1 from './levels/c1.json';
import c2 from './levels/c2.json';

const BASE = new Set(['work', 'live', 'like', 'play', 'have', 'go']);

describe('agreementIssues', () => {
  it.each([
    ['I is happy.', 1],
    ['I am happy.', 0],
    ['He are tired.', 1],
    ['They is at home.', 1],
    ['She work at a hospital.', 1],
    ['She works at a hospital.', 0],
    ['Does she work at a hospital?', 0],
    ["He doesn't like tea.", 0],
    ["He don't like tea.", 1],
    ['He have a cat.', 1],
    ['Do she like rice?', 1],
    ['Where does he live?', 0],
    ['Do it now.', 0],
    ['Are you? Is it open?', 0],
    ['Do you like tea? - Yes, I do.', 0],
    ['Yesterday she read a book.', 0],
    ['He can swim.', 0],
    ['I insist that he go.', 0],
    ['Ali and I are friends.', 0],
  ] as const)('%s -> %i issue(s)', (text, n) => {
    expect(agreementIssues(text, BASE)).toHaveLength(n);
  });

  it('skips verbs whose past equals the base and modals', () => {
    const set = baseVerbSet([{v1: 'read', v2: 'read'}, {v1: 'can'}, {v1: 'play', v2: 'played'}, {v1: 'get up', v2: 'got up'}]);
    expect([...set]).toEqual(['play']);
  });
});

describe('answer keys and examples', () => {
  it('fills a gap with the correct answer', () => {
    expect(fillGap('He ___ here.', 'is')).toBe('He is here.');
  });

  it('flags an answer that is not among its options and an out-of-range exam key', () => {
    const level = {
      units: [{lessons: [{id: 'x', exercises: [['gap', 'a ___', 'b', ['c', 'd']], ['hear', 't', 'q', 'yes', ['yes', 'yes']]]}]}],
      exam: {questions: [{id: 'e1', options: ['a', 'b'], correctIndex: 5}]},
    };
    expect(answerKeyIssues(level)).toHaveLength(3);
  });

  it('finds an example sentence reused for two headwords', () => {
    expect(duplicateExamples([{words: [['clock', 'soat', null, null, 'It is on the wall.'], ['wall', 'devor', null, null, 'It is on the wall']]}])).toHaveLength(1);
  });
});

describe('real course content', () => {
  const levels = {a1, a2, b1, b2, c1, c2};
  const base = baseVerbSet(verbs);

  it('has no pronoun/verb agreement errors in any English text', () => {
    const found: string[] = [];
    for (const [id, level] of Object.entries(levels)) {
      for (const {where, text} of englishTexts(level)) {
        for (const issue of agreementIssues(text, base)) found.push(`${id} ${where}: ${issue} in "${text}"`);
      }
    }
    expect(found).toEqual([]);
  });

  it('has every answer key among its options', () => {
    const found = Object.entries(levels).flatMap(([id, level]) => answerKeyIssues(level).map(i => `${id} ${i}`));
    expect(found).toEqual([]);
  });

  it('scans a substantial amount of English text', () => {
    const n = Object.values(levels).reduce((s, l) => s + englishTexts(l).length, 0);
    expect(n).toBeGreaterThan(1000);
  });
});
