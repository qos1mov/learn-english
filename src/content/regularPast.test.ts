import {describe, expect, it} from 'vitest';
import {regularPast} from './compile';
import {verbs} from './index';

describe('regularPast', () => {
  it('adds -d when the base form ends in -e', () => {
    expect(regularPast('mitigate')).toBe('mitigated');
    expect(regularPast('exacerbate')).toBe('exacerbated');
    expect(regularPast('corroborate')).toBe('corroborated');
    expect(regularPast('advocate')).toBe('advocated');
    expect(regularPast('facilitate')).toBe('facilitated');
    expect(regularPast('agree')).toBe('agreed');
  });

  it('replaces consonant + y with -ied, and keeps vowel + y as -yed', () => {
    expect(regularPast('study')).toBe('studied');
    expect(regularPast('play')).toBe('played');
  });

  it('adds -ked for verbs ending in -c, and -ed otherwise', () => {
    expect(regularPast('picnic')).toBe('picnicked');
    expect(regularPast('walk')).toBe('walked');
  });

  it('never generates misspelled -eed forms in the compiled curriculum', () => {
    const regular = verbs.filter(v => v.kind === 'regular');
    expect(regular.length).toBeGreaterThan(0);
    for (const v of regular) {
      if (v.v1.endsWith('e') && !v.v1.endsWith('ee')) {
        expect(v.v2).toBe(v.v1 + 'd');
        expect(v.v3).toBe(v.v1 + 'd');
      }
      expect(v.v2).not.toMatch(/[^aeiou]eed$/);
    }
  });
});
