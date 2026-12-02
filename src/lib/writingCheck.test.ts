import {WRITING_TASKS, tasksForStage} from '../content/writingTasks';
import {
  addWritingVersion,
  applyTaskOutcome,
  emptyWriting,
  mergeWriting,
  normalizeWriting,
  recordWritingMistakes,
  topMistakes,
  versionsFor,
} from './writing';
import {
  OFFLINE_CANNOT_CHECK_UZ,
  checkWritingOffline,
  hintLevelForStage,
  isStageUnlocked,
  isTaskAccessible,
  stageProgress,
} from './writingCheck';

describe('offline writing checker', () => {
  const a1Task = WRITING_TASKS.find(t => t.id === 'a1-like-food')!;

  it('passes a valid A1 sentence with an acceptable alternative connector', () => {
    const res = checkWritingOffline(a1Task, 'I enjoy plov since it is delicious.');
    expect(res.passed).toBe(true);
    expect(res.words).toBe(7);
    expect(res.sentences).toBe(1);
    expect(res.cannotCheckUz).toBe(OFFLINE_CANNOT_CHECK_UZ);
  });

  it('flags missing capitalization, lowercase i, and missing ending punctuation', () => {
    const res = checkWritingOffline(a1Task, 'i like tea because it is warm');
    expect(res.passed).toBe(false);
    const codes = res.issues.map(i => i.code);
    expect(codes).toContain('capitalization');
    expect(codes).toContain('pronoun_i');
    expect(codes).toContain('punctuation_end');
  });

  it('provides a non-blocking hint for missing am in A1 without failing if other rules pass', () => {
    const intro = WRITING_TASKS.find(t => t.id === 'a1-intro-sentence')!;
    const res = checkWritingOffline(intro, 'I happy today in Tashkent.');
    expect(res.issues.some(i => i.code === 'missing_be_verb' && i.severity === 'hint')).toBe(true);
    expect(res.passed).toBe(true);
  });
});

describe('stage unlocking, hint fading, mistakes, and versions', () => {
  it('unlocks A1 by default and unlocks A2 only after all A1 tasks pass', () => {
    let w = emptyWriting();
    expect(isStageUnlocked(w, 'A1', WRITING_TASKS)).toBe(true);
    expect(isStageUnlocked(w, 'A2', WRITING_TASKS)).toBe(false);

    for (const t of tasksForStage('A1')) {
      w = applyTaskOutcome(w, t.id, true, 8, '2026-12-02T10:00:00Z');
    }
    expect(stageProgress(w, 'A1', WRITING_TASKS).complete).toBe(true);
    expect(isStageUnlocked(w, 'A2', WRITING_TASKS)).toBe(true);
    expect(isStageUnlocked(w, 'B1', WRITING_TASKS)).toBe(false);
  });

  it('keeps tasks with existing saved drafts accessible even when their stage is locked', () => {
    const b2Task = WRITING_TASKS.find(t => t.id === 't2-remote-work')!;
    const w = {
      ...emptyWriting(),
      drafts: {
        't2-remote-work': {
          taskId: 't2-remote-work',
          kind: 'task2' as const,
          text: 'Existing draft',
          elapsedSec: 10,
          updatedAt: '2026-12-01T00:00:00Z',
        },
      },
    };
    expect(isStageUnlocked(w, 'B2', WRITING_TASKS)).toBe(false);
    expect(isTaskAccessible(w, b2Task, WRITING_TASKS)).toBe(true);
  });

  it('fades hints from full to light to none as tasks in a stage are passed', () => {
    let w = emptyWriting();
    const a1 = tasksForStage('A1');
    expect(hintLevelForStage(w, 'A1', WRITING_TASKS)).toBe('full');
    w = applyTaskOutcome(w, a1[0].id, true, 8, '2026-12-02T10:00:00Z');
    expect(hintLevelForStage(w, 'A1', WRITING_TASKS)).toBe('light');
    w = applyTaskOutcome(w, a1[1].id, true, 8, '2026-12-02T10:01:00Z');
    expect(hintLevelForStage(w, 'A1', WRITING_TASKS)).toBe('none');
  });

  it('tracks recurring mistakes, versions, and merges them commutatively', () => {
    let a = emptyWriting();
    a = recordWritingMistakes(a, [{code: 'capitalization', labelUz: 'Bosh harf yo‘q'}], '2026-12-02T10:00:00Z');
    a = recordWritingMistakes(a, [{code: 'capitalization', labelUz: 'Bosh harf yo‘q'}], '2026-12-02T10:01:00Z');
    a = addWritingVersion(a, {
      id: 'v1',
      taskId: 'a1-intro-sentence',
      text: 'i am Ali.',
      words: 3,
      savedAt: '2026-12-02T10:00:00Z',
      source: 'offline',
      passed: false,
    });

    let b = emptyWriting();
    b = applyTaskOutcome(b, 'a1-intro-sentence', true, 7, '2026-12-02T10:02:00Z');
    b = addWritingVersion(b, {
      id: 'v2',
      taskId: 'a1-intro-sentence',
      text: 'I am Ali from Tashkent.',
      words: 5,
      savedAt: '2026-12-02T10:02:00Z',
      source: 'offline',
      passed: true,
    });

    const ab = mergeWriting(a, b);
    const ba = mergeWriting(b, a);
    expect(ab).toEqual(ba);
    expect(topMistakes(ab)[0].count).toBe(2);
    expect(versionsFor(ab, 'a1-intro-sentence')).toHaveLength(2);
    expect(normalizeWriting(ab)).toEqual(ab);
  });
});
