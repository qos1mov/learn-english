/**
 * English inflection for generated forms (ROADMAP Phase 1, section 9.3 B).
 * One module, shared by the content compiler and the Tenses lab, so every
 * generated form follows the same spelling rules.
 *
 * Doubling policy: one-syllable consonant-vowel-consonant verbs double the last
 * consonant (stop -> stopped, plan -> planned). Longer verbs double only when
 * the last syllable is stressed; those are listed in STRESSED_FINAL. Unstressed
 * endings follow US spelling (visit -> visited, open -> opened, travel -> traveled).
 */

const VOWEL = /[aeiou]/;

/** Verbs of two or more syllables with a stressed final syllable. */
const STRESSED_FINAL = new Set([
  'admit', 'commit', 'permit', 'omit', 'submit', 'emit', 'transmit',
  'prefer', 'refer', 'confer', 'defer', 'infer', 'occur', 'recur', 'incur', 'deter',
  'regret', 'control', 'patrol', 'compel', 'expel', 'propel', 'rebel', 'repel',
  'equip', 'begin', 'forget', 'upset', 'forbid', 'abhor',
]);

/** Words that end in consonant+vowel+consonant but never double (w, x, y endings are handled by the rule). */
const NEVER_DOUBLE = new Set(['fix', 'mix', 'snow', 'show', 'play']);

function syllables(word: string): number {
  const groups = word.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}

/** True when the final consonant doubles before -ed / -ing. */
export function doublesFinal(verb: string): boolean {
  const v = verb.toLowerCase();
  if (NEVER_DOUBLE.has(v)) return false;
  if (!/[^aeiou][aeiou][^aeiouwxy]$/.test(v)) return false;
  // "qu" acts as one consonant: quit -> quitted is wrong US spelling; quiz -> quizzed.
  if (/qu[aeiou][^aeiou]$/.test(v) && v.length <= 4) return v === 'quiz';
  if (STRESSED_FINAL.has(v)) return true;
  return syllables(v) === 1;
}

/** Past / past participle of a regular verb: like -> liked, study -> studied, stop -> stopped, picnic -> picnicked. */
export function regularPast(verb: string): string {
  const v = verb.trim();
  const lower = v.toLowerCase();
  if (lower.endsWith('e')) return v + 'd';
  if (/[^aeiou]y$/.test(lower)) return v.slice(0, -1) + 'ied';
  if (/[aeiou]c$/.test(lower) && syllables(lower) > 1) return v + 'ked';
  if (doublesFinal(lower)) return v + v.slice(-1) + 'ed';
  return v + 'ed';
}

const THIRD_SPECIAL: Record<string, string> = {have: 'has', do: 'does', go: 'goes', be: 'is'};

/** He/she/it form: play -> plays, watch -> watches, study -> studies, go -> goes, have -> has. */
export function thirdPersonS(verb: string): string {
  const v = verb.trim();
  const lower = v.toLowerCase();
  if (THIRD_SPECIAL[lower]) return THIRD_SPECIAL[lower];
  if (/(s|sh|ch|x|z)$/.test(lower)) return v + 'es';
  if (/[^aeiou]o$/.test(lower)) return v + 'es';
  if (/[^aeiou]y$/.test(lower)) return v.slice(0, -1) + 'ies';
  return v + 's';
}

const ING_SPECIAL: Record<string, string> = {be: 'being', see: 'seeing', agree: 'agreeing', free: 'freeing', flee: 'fleeing', dye: 'dyeing'};

/** -ing form: make -> making, lie -> lying, run -> running, play -> playing, see -> seeing. */
export function ingForm(verb: string): string {
  const v = verb.trim();
  const lower = v.toLowerCase();
  if (ING_SPECIAL[lower]) return ING_SPECIAL[lower];
  if (lower.endsWith('ie')) return v.slice(0, -2) + 'ying';
  if (lower.endsWith('ee') || lower.endsWith('oe') || lower.endsWith('ye')) return v + 'ing';
  if (lower.endsWith('e') && lower.length > 2) return v.slice(0, -1) + 'ing';
  if (/[aeiou]c$/.test(lower) && syllables(lower) > 1) return v + 'king';
  if (doublesFinal(lower)) return v + v.slice(-1) + 'ing';
  return v + 'ing';
}

const IRREGULAR_PLURAL: Record<string, string> = {
  man: 'men', woman: 'women', child: 'children', person: 'people', tooth: 'teeth', foot: 'feet',
  mouse: 'mice', goose: 'geese', fish: 'fish', sheep: 'sheep', deer: 'deer',
  knife: 'knives', wife: 'wives', life: 'lives', leaf: 'leaves', half: 'halves', wolf: 'wolves',
  shelf: 'shelves', loaf: 'loaves', thief: 'thieves',
};

/** Consonant + o nouns that take -es; the rest (photo, piano, radio, video) take -s. */
const O_ES = new Set(['potato', 'tomato', 'hero', 'echo', 'veto', 'mosquito']);

/** Plural noun: book -> books, box -> boxes, city -> cities, potato -> potatoes, child -> children. */
export function plural(noun: string): string {
  const n = noun.trim();
  const lower = n.toLowerCase();
  if (IRREGULAR_PLURAL[lower]) return IRREGULAR_PLURAL[lower];
  if (/(s|sh|ch|x|z)$/.test(lower)) return n + 'es';
  if (/[^aeiou]y$/.test(lower)) return n.slice(0, -1) + 'ies';
  if (O_ES.has(lower)) return n + 'es';
  return n + 's';
}

export const _internal = {syllables, VOWEL};
