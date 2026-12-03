import {describe, expect, it} from 'vitest';
import {align, normalize, pairTip, summarize, APPROXIMATE_NOTE, type AsrResult} from './pronunciation';

const asr = (text: string, segments: AsrResult['segments'] = [{start: 0, end: 5, avg_logprob: -0.2, no_speech_prob: 0.01}]): AsrResult => ({
  text,
  words: text.split(/\s+/).filter(Boolean).map((word, i) => ({word, start: i * 0.4, end: i * 0.4 + 0.3})),
  segments,
});

describe('pronunciation', () => {
  it('normalizes punctuation, case and contractions the same way on both sides', () => {
    expect(normalize("I'm Ali. I can't swim!")).toEqual(['i', 'am', 'ali', 'i', 'can', 'not', 'swim']);
    expect(normalize('I am Ali, I cannot swim')).toEqual(['i', 'am', 'ali', 'i', 'can', 'not', 'swim']);
    expect(normalize('It\u2019s my brother\u2019s book.')).toEqual(['it', 'is', 'my', 'brother', 'book']);
  });

  it('marks every word heard on an exact match', () => {
    const s = summarize('I am a student.', asr('I am a student.'));
    expect(s.words.map(w => w.status)).toEqual(['heard', 'heard', 'heard', 'heard']);
    expect(s.heard).toBe(4);
    expect(s.tips).toEqual([]);
    expect(s.countsAsEvidence).toBe(true);
    expect(s.note).toBe(APPROXIMATE_NOTE);
  });

  it('treats a contraction and its full form as the same words', () => {
    expect(align('I am Ali.', asr("I'm Ali.")).every(w => w.status === 'heard')).toBe(true);
  });

  it('reports a missed word', () => {
    const r = align('She is a teacher.', asr('She a teacher.'));
    expect(r.map(w => w.status)).toEqual(['heard', 'missed', 'heard', 'heard']);
    expect(summarize('She is a teacher.', asr('She a teacher.')).tips[0]).toContain('"is" eshitilmadi');
  });

  it('gives a minimal-pair mouth tip for a substitution', () => {
    const r = align('This is a ship.', asr('This is a sheep.'));
    expect(r[3]).toEqual({word: 'ship', status: 'substituted', heard: 'sheep'});
    const s = summarize('I think so.', asr('I sink so.'));
    expect(s.tips[0]).toContain('tishlar orasiga');
    expect(pairTip('very', 'wery')).toContain('pastki labga');
    expect(pairTip('three', 'free')).toContain('tishlar orasiga');
    expect(pairTip('dog', 'doll')).toBeNull();
  });

  it('marks matched words unclear only past the confidence thresholds', () => {
    const low = align('I am Ali.', asr('I am Ali.', [{start: 0, end: 5, avg_logprob: -1.2, no_speech_prob: 0.01}]));
    expect(low.map(w => w.status)).toEqual(['unclear', 'unclear', 'unclear']);
    const silent = align('I am Ali.', asr('I am Ali.', [{start: 0, end: 5, avg_logprob: -0.3, no_speech_prob: 0.7}]));
    expect(silent[0].status).toBe('unclear');
    const edge = align('I am Ali.', asr('I am Ali.', [{start: 0, end: 5, avg_logprob: -0.8, no_speech_prob: 0.5}]));
    expect(edge.every(w => w.status === 'heard')).toBe(true);
  });

  it('counts as speaking evidence only when at least 70% of words are heard', () => {
    expect(summarize('I live in a big city.', asr('I live in a city.')).countsAsEvidence).toBe(true);
    expect(summarize('I live in a big city.', asr('I in city.')).countsAsEvidence).toBe(false);
    expect(summarize('I am Ali.', asr('')).countsAsEvidence).toBe(false);
  });

  it('returns at most two tips and no numeric score field', () => {
    const s = summarize('I think three very big ships.', asr('I sink tree wery pig sheeps.'));
    expect(s.tips.length).toBeLessThanOrEqual(2);
    expect(Object.keys(s).sort()).toEqual(['countsAsEvidence', 'heard', 'note', 'tips', 'total', 'words']);
  });
});
