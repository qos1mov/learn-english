import {
  canSubmitSpeaking,
  countWords,
  formatClock,
  paceLabel,
  wordsPerMinute,
} from './speaking';

const words = (n: number) => Array.from({length: n}, () => 'word').join(' ');

describe('speaking helpers', () => {
  it('counts words and calculates speaking pace', () => {
    expect(countWords('')).toBe(0);
    expect(countWords("I've lived in a fast-growing city for 5 years.")).toBe(9);
    expect(wordsPerMinute(120, 60)).toBe(120);
    expect(wordsPerMinute(0, 60)).toBe(0);
    expect(wordsPerMinute(50, 0)).toBe(0);
    expect(paceLabel(0)).toBe('No pace yet');
    expect(paceLabel(80)).toBe('Slow / deliberate');
    expect(paceLabel(130)).toBe('Natural IELTS pace');
    expect(paceLabel(170)).toBe('Fast');
  });

  it('formats clock and enforces 15 to 800 words', () => {
    expect(formatClock(125)).toBe('02:05');
    expect(formatClock(-3)).toBe('00:00');
    expect(canSubmitSpeaking(words(14))).toBe(false);
    expect(canSubmitSpeaking(words(15))).toBe(true);
    expect(canSubmitSpeaking(words(801))).toBe(false);
  });
});
