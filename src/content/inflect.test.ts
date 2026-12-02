import {describe, expect, it} from 'vitest';
import {doublesFinal, ingForm, plural, regularPast, thirdPersonS} from './inflect';
import {verbs} from './index';

const cases = (fn: (s: string) => string, table: [string, string][]) => {
  for (const [input, want] of table) expect(fn(input), input).toBe(want);
};

describe('regularPast spelling classes', () => {
  it('-e adds -d', () => cases(regularPast, [['like', 'liked'], ['arrive', 'arrived'], ['facilitate', 'facilitated'], ['agree', 'agreed'], ['prepare', 'prepared']]));
  it('consonant + y becomes -ied, vowel + y keeps -yed', () => cases(regularPast, [['study', 'studied'], ['try', 'tried'], ['apply', 'applied'], ['play', 'played'], ['enjoy', 'enjoyed']]));
  it('one-syllable CVC doubles', () => cases(regularPast, [['stop', 'stopped'], ['plan', 'planned'], ['shop', 'shopped'], ['drop', 'dropped'], ['chat', 'chatted']]));
  it('stressed final syllable doubles', () => cases(regularPast, [['prefer', 'preferred'], ['admit', 'admitted'], ['regret', 'regretted'], ['control', 'controlled'], ['occur', 'occurred']]));
  it('unstressed final syllable does not double (US spelling)', () => cases(regularPast, [['visit', 'visited'], ['open', 'opened'], ['listen', 'listened'], ['travel', 'traveled'], ['develop', 'developed'], ['happen', 'happened']]));
  it('w, x, y endings and vowel pairs never double', () => cases(regularPast, [['fix', 'fixed'], ['snow', 'snowed'], ['rain', 'rained'], ['cook', 'cooked'], ['need', 'needed']]));
  it('-ic adds -ked', () => cases(regularPast, [['picnic', 'picnicked'], ['panic', 'panicked']]));
  it('other verbs add -ed', () => cases(regularPast, [['walk', 'walked'], ['watch', 'watched'], ['help', 'helped'], ['want', 'wanted']]));
});

describe('thirdPersonS spelling classes', () => {
  it('specials', () => cases(thirdPersonS, [['have', 'has'], ['do', 'does'], ['go', 'goes'], ['be', 'is']]));
  it('-s, -sh, -ch, -x, -z add -es', () => cases(thirdPersonS, [['miss', 'misses'], ['wash', 'washes'], ['watch', 'watches'], ['fix', 'fixes'], ['buzz', 'buzzes']]));
  it('consonant + y becomes -ies', () => cases(thirdPersonS, [['study', 'studies'], ['try', 'tries'], ['play', 'plays']]));
  it('others add -s', () => cases(thirdPersonS, [['work', 'works'], ['live', 'lives'], ['eat', 'eats']]));
});

describe('ingForm spelling classes', () => {
  it('silent -e drops', () => cases(ingForm, [['make', 'making'], ['write', 'writing'], ['come', 'coming']]));
  it('-ee, be, see keep the e', () => cases(ingForm, [['see', 'seeing'], ['agree', 'agreeing'], ['be', 'being']]));
  it('-ie becomes -ying', () => cases(ingForm, [['lie', 'lying'], ['die', 'dying'], ['tie', 'tying']]));
  it('CVC doubles', () => cases(ingForm, [['run', 'running'], ['swim', 'swimming'], ['sit', 'sitting'], ['begin', 'beginning']]));
  it('no doubling otherwise', () => cases(ingForm, [['visit', 'visiting'], ['open', 'opening'], ['play', 'playing'], ['read', 'reading'], ['fix', 'fixing']]));
});

describe('plural spelling classes', () => {
  it('regular -s', () => cases(plural, [['book', 'books'], ['apple', 'apples'], ['day', 'days'], ['photo', 'photos']]));
  it('-es after s/sh/ch/x/z and some -o', () => cases(plural, [['bus', 'buses'], ['dish', 'dishes'], ['watch', 'watches'], ['box', 'boxes'], ['potato', 'potatoes'], ['tomato', 'tomatoes']]));
  it('consonant + y becomes -ies', () => cases(plural, [['city', 'cities'], ['baby', 'babies'], ['family', 'families']]));
  it('irregular and f/fe', () => cases(plural, [['child', 'children'], ['man', 'men'], ['woman', 'women'], ['person', 'people'], ['knife', 'knives'], ['leaf', 'leaves']]));
});

describe('doublesFinal', () => {
  it('decides doubling', () => {
    expect(doublesFinal('stop')).toBe(true);
    expect(doublesFinal('visit')).toBe(false);
    expect(doublesFinal('prefer')).toBe(true);
    expect(doublesFinal('fix')).toBe(false);
  });
});

describe('compiled curriculum', () => {
  it('every generated regular past form follows the inflection rules', () => {
    const regular = verbs.filter(v => v.kind === 'regular');
    expect(regular.length).toBeGreaterThan(0);
    for (const v of regular) {
      expect(v.v2, v.v1).toMatch(/^[a-z' -]+$/i);
      expect(v.v2, v.v1).not.toMatch(/[^aeiou]eed$|yed$(?<![aeiou]yed)|eed$(?<!ee[d])/);
      expect(v.v3, v.v1).toBe(v.v2);
    }
  });
});
