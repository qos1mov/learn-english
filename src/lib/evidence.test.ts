import {describe, expect, it} from 'vitest';
import {EVIDENCE_NEEDED, evidenceCount, isEvidenceMet, recordEvidence} from './evidence';

// storage.ts keeps an in-memory copy that localStorage.clear() does not reset,
// so every test uses its own learner id instead of relying on a cleared store.
let n = 0;
const learner = () => `learner-evidence-test-${++n}`;
const D = '2026-12-04';

describe('guided day evidence', () => {
  it('starts empty, so a step cannot be finished without real work', () => {
    const L = learner();
    expect(isEvidenceMet(L, D, 'listening')).toBe(false);
    expect(isEvidenceMet(L, D, 'speaking')).toBe(false);
    expect(evidenceCount(L, D, 'speaking')).toBe(0);
  });

  it('one checked listening task meets listening', () => {
    const L = learner();
    recordEvidence(L, D, 'listening', 'sec-1', 1);
    expect(isEvidenceMet(L, D, 'listening')).toBe(true);
  });

  it('speaking below the minimum word count is not enough', () => {
    const L = learner();
    recordEvidence(L, D, 'speaking', 'p1', EVIDENCE_NEEDED.speaking - 1);
    expect(isEvidenceMet(L, D, 'speaking')).toBe(false);
    recordEvidence(L, D, 'speaking', 'p1', EVIDENCE_NEEDED.speaking);
    expect(isEvidenceMet(L, D, 'speaking')).toBe(true);
  });

  it('repeating the same task never inflates the total', () => {
    const L = learner();
    recordEvidence(L, D, 'speaking', 'p1', 5);
    recordEvidence(L, D, 'speaking', 'p1', 5);
    recordEvidence(L, D, 'speaking', 'p1', 3);
    expect(evidenceCount(L, D, 'speaking')).toBe(5);
  });

  it('ignores zero or negative amounts and keeps days and learners apart', () => {
    const L = learner();
    recordEvidence(L, D, 'listening', 'sec-1', 0);
    recordEvidence(L, D, 'listening', 'sec-1', -1);
    expect(isEvidenceMet(L, D, 'listening')).toBe(false);
    recordEvidence(L, '2026-12-03', 'listening', 'sec-1', 1);
    recordEvidence(learner(), D, 'listening', 'sec-1', 1);
    expect(isEvidenceMet(L, D, 'listening')).toBe(false);
  });
});
