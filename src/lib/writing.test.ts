import {canSubmit, countWords, emptyWriting, mergeWriting, normalizeWriting, applySubmission, type WritingFeedback, type WritingSubmission} from './writing';

const crit = {band: 6, summary: 'ok', issues: []};
const feedback: WritingFeedback = {criteria: {taskResponse: crit, coherence: crit, lexical: crit, grammar: crit}, overall: 6, nextSteps: ['Plan first'], model: 'gpt-oss:120b', estimate: true};
const sub = (id: string, at: string): WritingSubmission => ({id, taskId: 't2-remote-work', kind: 'task2', text: 'x', words: 1, elapsedSec: 0, submittedAt: at, feedback});
const words = (n: number) => Array.from({length: n}, () => 'word').join(' ');

describe('writing helpers', () => {
  it('counts words like an examiner', () => {
    expect(countWords('')).toBe(0);
    expect(countWords("It's a well-known fact: 25 people agreed.")).toBe(7);
    expect(countWords('well-known')).toBe(1);
    expect(countWords("It's")).toBe(1);
    expect(countWords('student’s essay')).toBe(2);
    expect(countWords('  spaced   out\n\nlines ')).toBe(3);
  });
  it('requires 50 to 1200 words to submit', () => {
    expect(canSubmit(words(49))).toBe(false);
    expect(canSubmit(words(50))).toBe(true);
    expect(canSubmit(words(1201))).toBe(false);
  });
  it('keeps only the last 5 submissions and merges both copies once', () => {
    let w = emptyWriting();
    for (let i = 0; i < 7; i++) w = applySubmission(w, sub(`s${i}`, `2026-12-0${i + 1}T00:00:00Z`));
    expect(w.submissions.map(s => s.id)).toEqual(['s2', 's3', 's4', 's5', 's6']);
    const merged = mergeWriting(w, {drafts: {}, submissions: [sub('s6', '2026-12-07T00:00:00Z')]});
    expect(merged.submissions).toHaveLength(5);
    expect(mergeWriting(merged, w)).toEqual(mergeWriting(w, merged));
  });
  it('drops malformed stored data instead of failing', () => {
    expect(normalizeWriting({drafts: {a: {bad: true}}, submissions: [{id: 1}]})).toEqual(emptyWriting());
  });
});
