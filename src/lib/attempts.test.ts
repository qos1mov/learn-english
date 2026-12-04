import {ATTEMPT_LIMIT, addAttempt, mergeAttempts, normalizeAttempts, type TaskAttempt} from './attempts';
import {emptyProgress, isLearnerProgress, normalizeProgress} from '../state/model';
import {mergeProgress} from '../state/merge';

describe('task attempts ("oldin bajarilgan")', () => {
  it('counts every finish and keeps the best score and the first and last day', () => {
    let m = addAttempt(undefined, 'reading:p1', {score: 5, total: 10}, '2026-12-01');
    m = addAttempt(m, 'reading:p1', {score: 8, total: 10}, '2026-12-02');
    m = addAttempt(m, 'reading:p1', {score: 3, total: 10}, '2026-12-03');
    expect(m['reading:p1']).toEqual({first: '2026-12-01', last: '2026-12-03', times: 3, best: 8, total: 10});
  });

  it('merges two phones without losing a finish, the same both ways', () => {
    const a = {x: {first: '2026-12-01', last: '2026-12-02', times: 2, best: 4, total: 5}} satisfies Record<string, TaskAttempt>;
    const b = {x: {first: '2026-11-30', last: '2026-12-01', times: 3, best: 3, total: 5}, y: {first: '2026-12-01', last: '2026-12-01', times: 1, best: 40, total: 0}};
    const ab = mergeAttempts(a, b);
    expect(ab).toEqual(mergeAttempts(b, a));
    expect(ab.x).toEqual({first: '2026-11-30', last: '2026-12-02', times: 3, best: 4, total: 5});
    expect(ab.y.times).toBe(1);
  });

  it('drops malformed records and keeps the save small', () => {
    expect(normalizeAttempts({ok: {first: '2026-12-01', last: '2026-12-01', times: 1, best: 1, total: 1}, bad: {first: 'x'}, n: 3})).toEqual({
      ok: {first: '2026-12-01', last: '2026-12-01', times: 1, best: 1, total: 1},
    });
    const many: Record<string, TaskAttempt> = {};
    for (let i = 0; i < ATTEMPT_LIMIT + 20; i++) many[`k${i}`] = {first: '2026-12-01', last: '2026-12-01', times: 1, best: 0, total: 1};
    expect(Object.keys(normalizeAttempts(many))).toHaveLength(ATTEMPT_LIMIT);
  });

  it('rides along in the synced progress (shape check, normalize, merge)', () => {
    const p = {...emptyProgress('u', 'g1'), attempts: addAttempt(undefined, 'speaking:p1', {score: 30, total: 0}, '2026-12-01')};
    expect(isLearnerProgress(p)).toBe(true);
    expect(normalizeProgress(p).attempts).toEqual(p.attempts);
    const merged = mergeProgress(emptyProgress('u', 'g1'), p);
    expect(merged.attempts?.['speaking:p1']?.best).toBe(30);
  });
});
