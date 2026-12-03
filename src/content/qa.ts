/**
 * Language QA for course content (ROADMAP 5.7, Phase 3-4): pronoun/verb agreement in English
 * text, answer keys that must be among their options, and example sentences reused for
 * different headwords. Pure functions; used by scripts/content-inventory.ts and qa.test.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

export interface EnglishText {
  where: string;
  text: string;
}

const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must']);
/** Words before he/she after which a base verb is correct (Does he work? Can she swim? ...that he go). */
const EXEMPT_PREV = new Set([
  'does', "doesn't", 'did', "didn't", 'can', "can't", 'cannot', 'will', "won't", 'would', "wouldn't",
  'should', "shouldn't", 'must', 'could', "couldn't", 'may', 'might', 'that', 'not', 'do', "don't",
]);
const CLAUSE_START = new Set(['', 'what', 'where', 'when', 'why', 'how', 'who', 'which']);

/** Base forms that are unambiguous (past differs from base, so 'she read' is not flagged). */
export function baseVerbSet(list: readonly {v1: string; v2?: string | null}[]): Set<string> {
  const out = new Set<string>();
  for (const v of list) {
    const b = v.v1.trim().toLowerCase();
    if (!b || /\s/.test(b) || MODALS.has(b)) continue;
    if (v.v2 && v.v2.trim().toLowerCase() === b) continue;
    out.add(b);
  }
  return out;
}

/** Agreement problems in one English text, e.g. "I is", "she work", "Do he ...?". */
export function agreementIssues(text: string, baseVerbs: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const clauses = text.replace(/[\u2019\u2018]/g, "'").toLowerCase().split(/[.?!;:,"()\u2192]|\s[-\u2013\u2014]\s/);
  for (const clause of clauses) {
    const t = clause.match(/[a-z']+/g) ?? [];
    for (let i = 0; i < t.length - 1; i++) {
      const s = t[i];
      const v = t[i + 1];
      const prev = i > 0 ? t[i - 1] : '';
      if (s === 'i' && prev !== 'and' && (v === 'is' || v === 'are')) out.push(`"I ${v}"`);
      else if ((s === 'he' || s === 'she' || s === 'it') && (v === 'am' || v === 'are')) out.push(`"${s} ${v}"`);
      else if ((s === 'we' || s === 'they' || s === 'you') && (v === 'is' || v === 'am')) out.push(`"${s} ${v}"`);
      else if ((s === 'he' || s === 'she') && !EXEMPT_PREV.has(prev) && (v === "don't" || baseVerbs.has(v))) out.push(`"${s} ${v}" (he/she needs -s or doesn't)`);
      if (CLAUSE_START.has(prev) && s === 'do' && (v === 'he' || v === 'she')) out.push(`"do ${v}" (needs does)`);
      if (CLAUSE_START.has(prev) && s === 'does' && (v === 'i' || v === 'you' || v === 'we' || v === 'they')) out.push(`"does ${v}" (needs do)`);
    }
  }
  return out;
}

export function fillGap(text: string, answer: string): string {
  return text.replace(/_{2,}/g, answer);
}

const tileText = (tiles: string) =>
  tiles
    .split(/\s+/)
    .map(t => t.replace(/:[a-z]+$/, '').replace(/_/g, ' '))
    .join(' ');

/** Every English sentence a level shows or speaks, with gaps filled by the correct answer. */
export function englishTexts(level: Json): EnglishText[] {
  const out: EnglishText[] = [];
  const add = (where: string, text: unknown) => {
    if (typeof text === 'string' && text.trim()) out.push({where, text});
  };
  const prompt = (where: string, p: unknown, answer: unknown) => {
    if (typeof p !== 'string') return;
    add(where, typeof answer === 'string' && /_{2,}/.test(p) ? fillGap(p, answer) : p);
  };
  for (const w of level.words ?? []) add(`word ${w[0]}`, w[4]);
  for (const u of level.units ?? []) {
    for (const l of u.lessons ?? []) {
      for (const ex of l.formula?.examples ?? []) add(`lesson ${l.id} formula`, ex);
      (l.exercises ?? []).forEach((e: Json, i: number) => {
        const where = `lesson ${l.id} ex ${i + 1} ${e[0]}`;
        if (e[0] === 'gap' && typeof e[1] === 'string' && typeof e[2] === 'string') add(where, fillGap(e[1], e[2]));
        else if (e[0] === 'hear') add(where, e[1]);
        else if (e[0] === 'build' && typeof e[1] === 'string') add(where, tileText(e[1]));
      });
    }
  }
  for (const r of level.reading ?? []) {
    for (const p of r.paragraphs ?? []) add(`reading ${r.id} ${p.id}`, p.text);
    for (const q of r.questions ?? []) prompt(`reading ${q.id}`, q.prompt, q.answer);
  }
  for (const t of level.listening ?? []) {
    (t.transcript ?? []).forEach((line: Json, i: number) => add(`listening ${t.id} line ${i}`, line.text));
    for (const q of t.questions ?? []) prompt(`listening ${q.id}`, q.prompt, q.answer);
  }
  for (const s of level.speaking ?? []) {
    add(`speaking ${s.id} prompt`, s.prompt);
    for (const b of s.bullets ?? []) add(`speaking ${s.id} bullet`, b);
    add(`speaking ${s.id} sample`, s.sampleAnswer);
  }
  for (const w of level.writing ?? []) add(`writing ${w.id} prompt`, w.prompt);
  for (const c of level.checkpoints ?? []) for (const q of c.questions ?? []) prompt(`checkpoint ${c.id} ${q.id}`, q.prompt, Array.isArray(q.options) ? q.options[q.correctIndex] : undefined);
  for (const q of level.exam?.questions ?? []) prompt(`exam ${q.id}`, q.prompt, Array.isArray(q.options) ? q.options[q.correctIndex] : undefined);
  return out;
}

/** Answer keys that are not among their options, repeated options, out-of-range exam keys. */
export function answerKeyIssues(level: Json): string[] {
  const out: string[] = [];
  const check = (where: string, answer: unknown, options: unknown) => {
    if (!Array.isArray(options)) return;
    if (!options.includes(answer)) out.push(`${where}: answer "${String(answer)}" is not among its options`);
    if (new Set(options).size !== options.length) out.push(`${where}: repeated option`);
  };
  for (const u of level.units ?? []) {
    for (const l of u.lessons ?? []) {
      (l.exercises ?? []).forEach((e: Json, i: number) => {
        const where = `lesson ${l.id} ex ${i + 1} ${e[0]}`;
        if (e[0] === 'gap') check(where, e[2], e[3]);
        else if (e[0] === 'hear') check(where, e[3], e[4]);
      });
    }
  }
  for (const kind of ['reading', 'listening'] as const) {
    for (const x of level[kind] ?? []) for (const q of x.questions ?? []) check(`${kind} ${q.id}`, q.answer, q.options);
  }
  for (const c of level.checkpoints ?? []) {
    for (const q of c.questions ?? []) {
      const n = Array.isArray(q.options) ? q.options.length : 0;
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= n) out.push(`checkpoint ${c.id} ${q.id}: correctIndex ${String(q.correctIndex)} outside ${n} options`);
      else if (new Set(q.options).size !== n) out.push(`checkpoint ${c.id} ${q.id}: repeated option`);
    }
  }
  for (const q of level.exam?.questions ?? []) {
    const n = Array.isArray(q.options) ? q.options.length : 0;
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= n) out.push(`exam ${q.id}: correctIndex ${String(q.correctIndex)} outside ${n} options`);
    else if (new Set(q.options).size !== n) out.push(`exam ${q.id}: repeated option`);
  }
  return out;
}

/** The same example sentence given for two or more different headwords. */
export function duplicateExamples(levels: readonly Json[]): {text: string; headwords: string[]}[] {
  const by = new Map<string, Set<string>>();
  for (const level of levels) {
    for (const w of level.words ?? []) {
      if (typeof w[4] !== 'string') continue;
      const key = w[4].trim().toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/[.!?]+$/, '');
      by.set(key, (by.get(key) ?? new Set<string>()).add(String(w[0])));
    }
  }
  return [...by].filter(([, h]) => h.size > 1).map(([text, h]) => ({text, headwords: [...h]}));
}
