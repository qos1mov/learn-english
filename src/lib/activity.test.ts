import {describe, expect, it} from 'vitest';
import {
  ACTIVITY_WINDOW_MS,
  accuracyPercent,
  emptyDailyActivity,
  formatDuration,
  isActiveTick,
  isTooFastAnswer,
  mergeActivity,
  normalizeActivity,
} from './activity';

describe('activity tracking rules', () => {
  it('counts active time only when visible, focused, and recent input/audio within 90s', () => {
    const now = 200_000;
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: now - 10_000, lastAudioMs: 0})).toBe(true);
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: now - ACTIVITY_WINDOW_MS, lastAudioMs: 0})).toBe(true);
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: now - ACTIVITY_WINDOW_MS - 1, lastAudioMs: 0})).toBe(false);
    expect(isActiveTick({visible: false, focused: true, nowMs: now, lastInputMs: now - 1000, lastAudioMs: 0})).toBe(false);
    expect(isActiveTick({visible: true, focused: false, nowMs: now, lastInputMs: now - 1000, lastAudioMs: 0})).toBe(false);
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: 0, lastAudioMs: 0})).toBe(false);
  });

  it('keeps active true during audio playback or within 90s of audio', () => {
    const now = 200_000;
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: 0, lastAudioMs: 0, audioPlaying: true})).toBe(true);
    expect(isActiveTick({visible: true, focused: true, nowMs: now, lastInputMs: 0, lastAudioMs: now - 30_000})).toBe(true);
    expect(isActiveTick({visible: false, focused: true, nowMs: now, lastInputMs: 0, lastAudioMs: 0, audioPlaying: true})).toBe(false);
  });

  it('flags answers faster than 1.5s as too-fast', () => {
    expect(isTooFastAnswer(800)).toBe(true);
    expect(isTooFastAnswer(1499)).toBe(true);
    expect(isTooFastAnswer(1500)).toBe(false);
    expect(isTooFastAnswer(-10)).toBe(false);
  });

  it('computes accuracy percentage and formats durations', () => {
    expect(accuracyPercent(emptyDailyActivity())).toBeNull();
    expect(accuracyPercent({...emptyDailyActivity(), answers: 10, correctAnswers: 8})).toBe(80);
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(3660)).toBe('1h 1m');
  });

  it('normalizes and merges daily activity safely', () => {
    const a = normalizeActivity({
      '2026-12-01': {openSeconds: 300, activeSeconds: 200, timesLeft: 1, answers: 10, correctAnswers: 8, tooFastAnswers: 1},
      invalid: {openSeconds: 99},
    });
    const b = normalizeActivity({
      '2026-12-01': {openSeconds: 250, activeSeconds: 240, timesLeft: 3, answers: 12, correctAnswers: 9, tooFastAnswers: 2},
    });
    const merged = mergeActivity(a, b);
    expect(Object.keys(merged)).toEqual(['2026-12-01']);
    expect(merged['2026-12-01']).toEqual({
      openSeconds: 300,
      activeSeconds: 240,
      timesLeft: 3,
      answers: 12,
      correctAnswers: 9,
      tooFastAnswers: 2,
    });
  });
});
