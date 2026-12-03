/**
 * Deterministic writing checker: pure rules, Uzbek explanations, no network and no score.
 * Only fixes marked `certain` are applied in the rewrite; everything else is a suggestion.
 */
import {countWords, type WritingStage} from './writing';

export type Severity = 'error' | 'warning' | 'tip';
export type RuleId =
  | 'capital_start' | 'capital_i' | 'end_punct' | 'word_count' | 'missing_be'
  | 'be_agreement' | 'third_person_s' | 'do_does' | 'a_an' | 'repeated_word';

export interface Finding {
  rule: RuleId;
  severity: Severity;
  start: number;
  end: number;
  messageUz: string;
  fix?: string;
  certain: boolean;
}
export interface Token {text: string; lower: string; start: number; end: number}
export interface Sentence {text: string; start: number; end: number; tokens: Token[]}
export interface CheckInput {text: string; stage: WritingStage; minWords?: number; maxWords?: number}
export interface Criterion {labelUz: string; passed: boolean}
export interface CheckResult {
  strengths: string[];
  topFixes: Finding[];
  moreFixes: Finding[];
  allFindings: Finding[];
  rewrite: string;
  criteria: Criterion[];
}

const SUBJECT_BE: Record<string, 'am' | 'is' | 'are'> = {i: 'am', you: 'are', he: 'is', she: 'is', it: 'is', we: 'are', they: 'are'};
const SINGULAR = new Set(['he', 'she', 'it']);
const BE = new Set(['am', 'is', 'are']);
const CONJ = new Set(['and', 'but', 'so', 'because', 'when', 'if', 'or']);
const WH = new Set(['what', 'where', 'when', 'why', 'how', 'who']);
const QUESTION_START = new Set([...WH, 'do', 'does', 'did', 'is', 'are', 'am', 'can', 'will']);
const AFTER_MISSING_BE = new Set([
  'a', 'an', 'the', 'from', 'here', 'there', 'happy', 'sad', 'tired', 'busy', 'ready', 'hungry', 'thirsty',
  'late', 'fine', 'good', 'bad', 'tall', 'short', 'young', 'old', 'big', 'small', 'cold', 'hot', 'sick', 'angry', 'married',
]);
const BASE_VERBS = new Set([
  'like', 'live', 'work', 'play', 'go', 'have', 'do', 'want', 'eat', 'drink', 'read', 'watch', 'speak', 'study', 'need',
  'love', 'know', 'get', 'come', 'teach', 'write', 'swim', 'run', 'cook', 'wash', 'finish', 'help', 'make', 'take', 'see',
]);
const REPEAT_OK = new Set(['had', 'that']);
const AN_EXCEPT = /^(hour|honest|honou?r|heir)/;
const A_EXCEPT = /^(uni|use|usu|ure|eu|one|once|ewe)/;

/** Rules first in this list are taught first, so they are shown first. */
const WEIGHT: RuleId[] = ['capital_i', 'missing_be', 'be_agreement', 'third_person_s', 'do_does', 'a_an', 'capital_start', 'end_punct', 'word_count', 'repeated_word'];
const SEVERITY: Severity[] = ['error', 'warning', 'tip'];

export function tokenize(text: string): Token[] {
  return [...text.matchAll(/[A-Za-z]+(?:['\u2019][A-Za-z]+)?/g)].map(m => ({
    text: m[0], lower: m[0].toLowerCase().replace('\u2019', "'"), start: m.index!, end: m.index! + m[0].length,
  }));
}

export function sentencesOf(text: string): Sentence[] {
  const tokens = tokenize(text);
  return [...text.matchAll(/[^.!?\n]+[.!?]*/g)]
    .map(m => {
      const start = m.index! + (m[0].length - m[0].trimStart().length);
      const t = m[0].trim();
      return {text: t, start, end: start + t.length};
    })
    .filter(s => /[A-Za-z]/.test(s.text))
    .map(s => ({...s, tokens: tokens.filter(t => t.start >= s.start && t.end <= s.end)}));
}

const capitalize = (w: string) => w[0].toUpperCase() + w.slice(1);
const sameCase = (model: string, w: string) => (/^[A-Z]/.test(model) ? capitalize(w) : w);

export function thirdPersonS(v: string): string {
  if (v === 'have') return 'has';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}

export function wantsAn(word: string): boolean {
  const w = word.toLowerCase();
  if (AN_EXCEPT.test(w)) return true;
  if (A_EXCEPT.test(w)) return false;
  return /^[aeiou]/.test(w);
}

/** A pronoun counts as a subject only at a clause start, so 'I like it a lot' is never flagged. */
function isSubject(text: string, s: Sentence, i: number): boolean {
  if (i === 0) return true;
  const prev = s.tokens[i - 1];
  return CONJ.has(prev.lower) || text.slice(prev.end, s.tokens[i].start).includes(',');
}

const at = (rule: RuleId, t: {start: number; end: number}, severity: Severity, messageUz: string, fix?: string, certain = true): Finding =>
  ({rule, severity, start: t.start, end: t.end, messageUz, ...(fix !== undefined ? {fix} : {}), certain});

type Rule = (text: string, sentences: Sentence[], input: CheckInput) => Finding[];

const capitalStart: Rule = (_t, sentences) =>
  sentences.filter(s => /^[a-z]/.test(s.text)).map(s =>
    at('capital_start', {start: s.start, end: s.start + 1}, 'error', 'Gap bosh harf bilan boshlanadi: "My name is Ali."', s.text[0].toUpperCase()));

const capitalI: Rule = (_t, sentences) =>
  sentences.flatMap(s => s.tokens).filter(t => t.text === 'i' || /^i['\u2019]/.test(t.text)).map(t =>
    at('capital_i', t, 'error', '"I" (men) har doim katta harf bilan yoziladi: "I am a student."', 'I' + t.text.slice(1)));

const endPunct: Rule = (text, sentences) => {
  const body = text.trimEnd();
  if (!body || /[.!?"')\]]$/.test(body)) return [];
  const last = sentences[sentences.length - 1];
  const mark = last && QUESTION_START.has(last.tokens[0]?.lower ?? '') ? '?' : '.';
  return [at('end_punct', {start: body.length, end: body.length}, 'error', `Gap oxiriga tinish belgisi qo\u2018ying: "${mark === '?' ? 'Where is it?' : 'I am Ali.'}"`, mark)];
};

const wordCount: Rule = (text, _s, input) => {
  const n = countWords(text);
  if (input.minWords !== undefined && n < input.minWords) {
    return [at('word_count', {start: 0, end: 0}, 'error', `Kamida ${input.minWords} ta so\u2018z yozing (hozir ${n} ta).`, undefined, false)];
  }
  if (input.maxWords !== undefined && n > input.maxWords) {
    return [at('word_count', {start: 0, end: 0}, 'warning', `Bu topshiriqda ${input.maxWords} ta so\u2018zgacha yozing (hozir ${n} ta).`, undefined, false)];
  }
  return [];
};

const missingBe: Rule = (text, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const be = SUBJECT_BE[t.lower];
    const next = s.tokens[i + 1];
    if (!be || !next || !isSubject(text, s, i) || !AFTER_MISSING_BE.has(next.lower)) return [];
    return [at('missing_be', t, 'error', `"${t.text}" dan keyin "${be}" kerak: "${t.text} ${be} ${next.text}".`, `${t.text} ${be}`)];
  }));

const beAgreement: Rule = (text, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const be = SUBJECT_BE[t.lower];
    const next = s.tokens[i + 1];
    if (!be || !next || !BE.has(next.lower) || next.lower === be || !isSubject(text, s, i)) return [];
    return [at('be_agreement', next, 'error', `"${t.text}" bilan "${be}" ishlatiladi: I am, he/she/it is, we/you/they are.`, sameCase(next.text, be))];
  }));

const thirdPerson: Rule = (text, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const next = s.tokens[i + 1];
    if (!SINGULAR.has(t.lower) || !next || !BASE_VERBS.has(next.lower) || !isSubject(text, s, i)) return [];
    const fixed = thirdPersonS(next.lower);
    return [at('third_person_s', next, 'error', `He/she/it bilan fe\u2019lga -s/-es qo\u2018shiladi: "${t.text} ${fixed}".`, sameCase(next.text, fixed))];
  }));

const doDoes: Rule = (_t, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const next = s.tokens[i + 1];
    if (!next) return [];
    const opensQuestion = i === 0 || WH.has(s.tokens[i - 1].lower);
    if (t.lower === 'do' && opensQuestion && SINGULAR.has(next.lower)) {
      return [at('do_does', t, 'error', 'He/she/it bilan so\u2018roqda "does": "Does he like tea?"', sameCase(t.text, 'does'))];
    }
    if (t.lower === 'does' && opensQuestion && next.lower in SUBJECT_BE && !SINGULAR.has(next.lower)) {
      return [at('do_does', t, 'error', 'I/you/we/they bilan so\u2018roqda "do": "Do they play football?"', sameCase(t.text, 'do'))];
    }
    if (SINGULAR.has(t.lower) && next.lower === "don't") {
      return [at('do_does', next, 'error', 'He/she/it bilan inkorda "doesn\'t": "She doesn\'t like tea."', "doesn't")];
    }
    if (t.lower in SUBJECT_BE && !SINGULAR.has(t.lower) && next.lower === "doesn't") {
      return [at('do_does', next, 'error', 'I/you/we/they bilan inkorda "don\'t": "They don\'t like tea."', "don't")];
    }
    return [];
  }));

const aAn: Rule = (_t, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const next = s.tokens[i + 1];
    if (!next || (t.lower !== 'a' && t.lower !== 'an')) return [];
    const want = wantsAn(next.text) ? 'an' : 'a';
    if (t.lower === want) return [];
    return [at('a_an', t, 'error', `Unli tovush oldidan "an", undosh oldidan "a": "${want} ${next.text}" (an apple, a car, an hour).`, sameCase(t.text, want))];
  }));

const repeated: Rule = (text, sentences) =>
  sentences.flatMap(s => s.tokens.flatMap((t, i) => {
    const next = s.tokens[i + 1];
    if (!next || next.lower !== t.lower || REPEAT_OK.has(t.lower) || text.slice(t.end, next.start).trim()) return [];
    return [at('repeated_word', {start: t.end, end: next.end}, 'warning', `"${t.text}" ketma-ket ikki marta yozilgan.`, '')];
  }));

const RULES: Rule[] = [capitalStart, capitalI, endPunct, wordCount, missingBe, beAgreement, thirdPerson, doDoes, aAn, repeated];

const order = (f: Finding) => SEVERITY.indexOf(f.severity) * 100 + WEIGHT.indexOf(f.rule);
const overlaps = (a: Finding, b: Finding) => (a.start === a.end || b.start === b.end ? a.start === b.start : a.start < b.end && b.start < a.end);

/** Most important first; of two findings on the same place, only the more important one is kept. */
function rank(findings: Finding[]): Finding[] {
  const kept: Finding[] = [];
  for (const f of [...findings].sort((a, b) => order(a) - order(b) || a.start - b.start)) {
    const positional = f.rule !== 'word_count';
    if (!positional || !kept.some(k => k.rule !== 'word_count' && overlaps(k, f))) kept.push(f);
  }
  return kept;
}

/** Applies only certain fixes, from the end backwards so earlier offsets stay valid. */
export function applyCertainFixes(text: string, findings: Finding[]): string {
  return findings
    .filter(f => f.certain && f.fix !== undefined)
    .sort((a, b) => b.start - a.start)
    .reduce((t, f) => t.slice(0, f.start) + f.fix + t.slice(f.end), text);
}

const has = (findings: Finding[], ...rules: RuleId[]) => findings.some(f => rules.includes(f.rule));

function criteriaFor(findings: Finding[]): Criterion[] {
  return [
    {labelUz: 'Bosh harf va tinish belgilari', passed: !has(findings, 'capital_start', 'capital_i', 'end_punct')},
    {labelUz: 'Fe\u2019l shakli (am/is/are, -s, do/does)', passed: !has(findings, 'missing_be', 'be_agreement', 'third_person_s', 'do_does')},
    {labelUz: 'Artikl (a/an)', passed: !has(findings, 'a_an')},
    {labelUz: 'Topshiriq hajmi', passed: !findings.some(f => f.rule === 'word_count' && f.severity === 'error')},
  ];
}

function strengthsFor(text: string, sentences: Sentence[], findings: Finding[]): string[] {
  const out: string[] = [];
  if (sentences.length && !has(findings, 'capital_start', 'capital_i')) out.push('Gaplar bosh harf bilan boshlangan.');
  if (text.trim() && !has(findings, 'end_punct')) out.push('Matn tinish belgisi bilan tugagan.');
  const usesBe = sentences.some(s => s.tokens.some((t, i) => t.lower in SUBJECT_BE && BE.has(s.tokens[i + 1]?.lower ?? '')));
  if (usesBe && !has(findings, 'be_agreement', 'missing_be')) out.push('am/is/are to\u2018g\u2018ri ishlatilgan.');
  const usesArticle = sentences.some(s => s.tokens.some(t => t.lower === 'a' || t.lower === 'an'));
  if (usesArticle && !has(findings, 'a_an')) out.push('a/an to\u2018g\u2018ri tanlangan.');
  return out.slice(0, 3);
}

export function checkWriting(input: CheckInput): CheckResult {
  const sentences = sentencesOf(input.text);
  const allFindings = rank(RULES.flatMap(rule => rule(input.text, sentences, input)));
  const limit = input.stage === 'A1' || input.stage === 'A2' ? 2 : 3;
  return {
    strengths: strengthsFor(input.text, sentences, allFindings),
    topFixes: allFindings.slice(0, limit),
    moreFixes: allFindings.slice(limit),
    allFindings,
    rewrite: applyCertainFixes(input.text, allFindings),
    criteria: criteriaFor(allFindings),
  };
}
