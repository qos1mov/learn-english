import {describe, expect, it} from 'vitest';
import {PLACEMENT_QUESTIONS, STAGE_A, STAGE_B, STAGE_C, type PlacementQuestion} from '../content/placementTest';
import {nextQuestion, scorePlacement, toRecord, type PlacementAnswer, type PlacementAnswers} from './placement';

type Policy = (q: PlacementQuestion) => PlacementAnswer;
const right: Policy = q => q.correctIndex;
const wrong: Policy = q => (q.correctIndex + 1) % q.options.length;

/** Plays the adaptive test with a policy and returns the answers and the order asked. */
function play(policy: Policy) {
  const answers: Record<string, PlacementAnswer> = {};
  const order: PlacementQuestion[] = [];
  for (let guard = 0; guard < 100; guard++) {
    const q = nextQuestion(answers);
    if (!q) break;
    order.push(q);
    answers[q.id] = policy(q);
  }
  return {answers: answers as PlacementAnswers, order, result: scorePlacement(answers)};
}

describe('placement bank', () => {
  it('has unique ids, valid answer keys, and Uzbek instructions on stages A and B', () => {
    const ids = PLACEMENT_QUESTIONS.map(q => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of PLACEMENT_QUESTIONS) {
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
      expect(new Set(q.options).size, q.id).toBe(q.options.length);
      expect(q.explanationUz.length, q.id).toBeGreaterThan(10);
    }
    for (const q of [...STAGE_A, ...STAGE_B]) expect(q.instructionUz, q.id).toBeTruthy();
    expect(STAGE_A.length).toBeGreaterThanOrEqual(3);
    expect(STAGE_A.length).toBeLessThanOrEqual(5);
    expect(STAGE_A.every(q => q.cefr === 'A1')).toBe(true);
    expect(STAGE_B.every(q => q.cefr === 'A1' || q.cefr === 'A2')).toBe(true);
  });

  it('every adaptive band has at least 2 items', () => {
    for (const band of ['A2', 'B1', 'B2', 'C1', 'C2'] as const) expect(STAGE_C.filter(q => q.cefr === band).length, band).toBeGreaterThanOrEqual(2);
  });
});

describe('adaptive order', () => {
  it('starts with the A1 anchors and never shows C1/C2 before stage A is done', () => {
    const {order} = play(right);
    expect(order.slice(0, STAGE_A.length).map(q => q.id)).toEqual(STAGE_A.map(q => q.id));
    const firstAdvanced = order.findIndex(q => q.cefr === 'C1' || q.cefr === 'C2');
    expect(firstAdvanced).toBeGreaterThanOrEqual(STAGE_A.length + STAGE_B.length);
  });

  it('all correct walks every band to C2', () => {
    const {order, result} = play(right);
    expect(order).toHaveLength(PLACEMENT_QUESTIONS.length);
    expect(result.recommended).toBe('C2');
    expect(result.startFromZero).toBe(false);
    expect(result.stoppedEarly).toBe(false);
  });

  it('stops early when the anchors fail', () => {
    const {order, result} = play(wrong);
    expect(order.length).toBeLessThanOrEqual(STAGE_A.length);
    expect(result.recommended).toBe('A1');
    expect(result.startFromZero).toBe(true);
    expect(result.stoppedEarly).toBe(true);
  });
});

describe('scoring cases (ROADMAP 4.4)', () => {
  it('only A1 items correct never yields B2 or above', () => {
    const {result, order} = play(q => (q.cefr === 'A1' ? q.correctIndex : wrong(q)));
    expect(['A1', 'A2']).toContain(result.recommended);
    expect(order.some(q => q.cefr === 'B2' || q.cefr === 'C1' || q.cefr === 'C2')).toBe(false);
  });

  it('failing the anchors gives A1 from zero', () => {
    expect(play(wrong).result).toMatchObject({recommended: 'A1', startFromZero: true});
  });

  it('Bilmayman and skip count as not correct, never as a penalty', () => {
    const dk = play(() => 'dontKnow').result;
    const sk = play(() => 'skip').result;
    expect(dk).toMatchObject({recommended: 'A1', startFromZero: true});
    expect(sk).toMatchObject({recommended: 'A1', startFromZero: true});
    expect(dk.correctCount).toBe(0);
  });

  it('no answers at all (timeout / empty) is A1 from zero', () => {
    const r = scorePlacement({});
    expect(r).toMatchObject({recommended: 'A1', startFromZero: true, askedCount: 0, correctCount: 0});
    const timeouts = play(() => null).result;
    expect(timeouts.recommended).toBe('A1');
  });

  it('anchors pass but basics fail: A1, not from lesson 1', () => {
    const {result} = play(q => (q.stage === 'A' ? q.correctIndex : wrong(q)));
    expect(result).toMatchObject({recommended: 'A1', startFromZero: false});
  });

  it('stage A boundary: 4/5 passes, 3/5 does not', () => {
    const failFirst = (n: number): Policy => q => (q.stage === 'A' && STAGE_A.indexOf(q) < n ? wrong(q) : q.correctIndex);
    expect(play(failFirst(1)).result.recommended).toBe('C2');
    const r2 = play(failFirst(2)).result;
    expect(r2.recommended).toBe('A1');
    expect(r2.startFromZero).toBe(true);
  });

  it('band boundary: fails B1, recommends A2 and stops there', () => {
    const {result, order} = play(q => (q.stage === 'C' && q.cefr === 'B1' ? wrong(q) : q.correctIndex));
    expect(result.recommended).toBe('A2');
    expect(result.stoppedEarly).toBe(true);
    expect(order.some(q => q.cefr === 'B2')).toBe(false);
  });

  it('mixed evidence starts lower: B2 failed after B1 passed gives B1', () => {
    const {result} = play(q => (q.cefr === 'B2' || q.cefr === 'C1' ? wrong(q) : q.correctIndex));
    expect(result.recommended).toBe('B1');
  });

  it('one wrong answer per band still passes a 3-item band', () => {
    const failed = new Set<string>();
    const {result} = play(q => {
      if (q.stage === 'C' && STAGE_C.filter(x => x.cefr === q.cefr).length >= 3 && !failed.has(q.cefr)) {
        failed.add(q.cefr);
        return wrong(q);
      }
      return q.correctIndex;
    });
    expect(result.recommended).toBe('C2');
  });

  it('the record keeps only version, recommendation, time and answers', () => {
    const {answers, result} = play(right);
    const rec = toRecord(answers, result, new Date('2026-12-02T10:00:00Z'));
    expect(Object.keys(rec).sort()).toEqual(['answers', 'recommended', 'startFromZero', 'takenAt', 'version']);
    expect(rec.version).toBe(2);
  });
});
