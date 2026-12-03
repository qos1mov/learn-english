import {describe, expect, it} from 'vitest';
import {localDayKey, markNotRecalled, masteryStatus, planForReturn, prioritizedReviews, REVIEW_CAP} from './reviewPlan';
import type {ItemState} from './srs';

const item = (id: string, over: Partial<ItemState> = {}): ItemState => ({id, box: 2, due: '2026-12-01', seen: 4, correct: 3, wrong: 1, ...over});

describe('reviewPlan', () => {
  it("'Bilmayman' adds no penalty and returns tomorrow", () => {
    const s = item('w-a', {box: 4, difficulty: 5, lapses: 1});
    const n = markNotRecalled(s, '2026-12-03');
    expect(n.difficulty).toBe(5);
    expect(n.lapses).toBe(1);
    expect(n.wrong).toBe(1);
    expect(n.box).toBe(1);
    expect(n.due).toBe('2026-12-04');
  });

  it('caps reviews at 15 and puts error-heavy, overdue items first', () => {
    const many = Array.from({length: 40}, (_, i) => item('w-' + String(i).padStart(2, '0')));
    many.push(item('w-hard', {wrong: 4, seen: 5, lapses: 2}));
    const r = prioritizedReviews(many, '2026-12-03');
    expect(r).toHaveLength(REVIEW_CAP);
    expect(r[0].id).toBe('w-hard');
  });

  it('excludes items not yet due and handles no due items', () => {
    expect(prioritizedReviews([item('w-x', {due: '2026-12-10'})], '2026-12-03')).toEqual([]);
  });

  it('missed days: 3-5 reviews plus the next lesson, no debt', () => {
    const items = Array.from({length: 30}, (_, i) => item('w-' + i));
    const p = planForReturn(items, '2026-11-30', '2026-12-03');
    expect(p.mode).toBe('returning');
    expect(p.reviews.length).toBeGreaterThanOrEqual(3);
    expect(p.reviews.length).toBeLessThanOrEqual(5);
    expect(p.includeNextLesson).toBe(true);
  });

  it('returning learner with only 1 due item is topped up to 3 reviews', () => {
    const items = [item('w-due'), ...Array.from({length: 10}, (_, i) => item('w-later-' + i, {due: '2026-12-20', wrong: i % 3, seen: 4}))];
    const p = planForReturn(items, '2026-11-30', '2026-12-03');
    expect(p.mode).toBe('returning');
    expect(p.reviews).toHaveLength(3);
    expect(p.reviews[0].id).toBe('w-due');
    expect(new Set(p.reviews.map(r => r.id)).size).toBe(3);
  });

  it('long break (7+ days) gives a short diagnostic review', () => {
    const items = Array.from({length: 30}, (_, i) => item('w-' + i));
    const p = planForReturn(items, '2026-11-20', '2026-12-03');
    expect(p.mode).toBe('diagnostic');
    expect(p.reviews.length).toBeLessThanOrEqual(5);
  });

  it('formative pass is not mastery; mastery needs 80% on two different days', () => {
    expect(masteryStatus([{day: '2026-12-01', accuracy: 0.65}])).toEqual({canContinue: true, mastered: false, masteredDays: 0});
    expect(masteryStatus([{day: '2026-12-01', accuracy: 0.9}, {day: '2026-12-01', accuracy: 0.85}]).mastered).toBe(false);
    expect(masteryStatus([{day: '2026-12-01', accuracy: 0.9}, {day: '2026-12-02', accuracy: 0.8}]).mastered).toBe(true);
  });

  it('day boundary follows the learner time zone', () => {
    const at = new Date('2026-12-02T20:30:00Z');
    expect(localDayKey(at, 'Asia/Tashkent')).toBe('2026-12-03');
    expect(localDayKey(at, 'UTC')).toBe('2026-12-02');
    const dst = new Date('2026-03-29T00:30:00Z');
    expect(localDayKey(dst, 'Europe/Berlin')).toBe('2026-03-29');
  });
});
