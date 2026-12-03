/**
 * Word-by-word comparison of a target sentence with what Whisper heard, with Uzbek pronunciation tips.
 * No score: only word states, the top tips and an honest note that the result is approximate.
 */
export type WordStatus = 'heard' | 'unclear' | 'missed' | 'substituted';
export interface WordResult {
  word: string;
  status: WordStatus;
  heard?: string;
}
export interface AsrWord {
  word: string;
  start: number | null;
  end: number | null;
}
export interface AsrSegment {
  start: number | null;
  end: number | null;
  avg_logprob: number | null;
  no_speech_prob: number | null;
}
export interface AsrResult {
  text: string;
  words: AsrWord[];
  segments: AsrSegment[];
}
export interface PronunciationSummary {
  words: WordResult[];
  heard: number;
  total: number;
  tips: string[];
  note: string;
  countsAsEvidence: boolean;
}

export const APPROXIMATE_NOTE = 'Taxminiy: model ba‘zan noto‘g‘ri talaffuzni to‘g‘rilab eshitadi.';
const UNCLEAR_LOGPROB = -0.8;
const UNCLEAR_NO_SPEECH = 0.5;
const EVIDENCE_SHARE = 0.7;

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcannot\b/g, 'can not'],
  [/\bcan't\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [/'d\b/g, ' would'],
  [/\b(it|he|she|that|what|there|here|who|where)'s\b/g, '$1 is'],
];

/** Lowercase words without punctuation; contractions expanded the same way on both sides. */
export function normalize(text: string): string[] {
  let s = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  for (const [re, to] of CONTRACTIONS) s = s.replace(re, to);
  return s
    .replace(/'s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

interface Token {
  word: string;
  time: number | null;
}

function heardTokens(asr: AsrResult): Token[] {
  if (asr.words.length === 0) return normalize(asr.text).map(word => ({word, time: null}));
  return asr.words.flatMap(w => normalize(w.word).map(word => ({word, time: w.start})));
}

function segmentAt(segments: AsrSegment[], time: number | null): AsrSegment | undefined {
  if (time === null) return segments.length === 1 ? segments[0] : undefined;
  return [...segments].reverse().find(s => s.start !== null && s.start <= time);
}

function isUnclear(seg: AsrSegment | undefined): boolean {
  if (!seg) return false;
  return (seg.avg_logprob !== null && seg.avg_logprob < UNCLEAR_LOGPROB) || (seg.no_speech_prob !== null && seg.no_speech_prob > UNCLEAR_NO_SPEECH);
}

/** Levenshtein alignment over words: each target word is heard, unclear, missed or substituted. */
export function align(target: string, asr: AsrResult): WordResult[] {
  const t = normalize(target);
  const h = heardTokens(asr);
  const n = t.length;
  const m = h.length;
  const dp = Array.from({length: n + 1}, (_, i) => Array.from({length: m + 1}, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j - 1] + (t[i - 1] === h[j - 1].word ? 0 : 1), dp[i - 1][j] + 1, dp[i][j - 1] + 1);

  const out: WordResult[] = new Array(n);
  let i = n;
  let j = m;
  while (i > 0) {
    const cost = j > 0 && t[i - 1] === h[j - 1].word ? 0 : 1;
    if (j > 0 && dp[i][j] === dp[i - 1][j - 1] + cost) {
      const tok = h[j - 1];
      out[i - 1] =
        cost === 0
          ? {word: t[i - 1], status: isUnclear(segmentAt(asr.segments, tok.time)) ? 'unclear' : 'heard'}
          : {word: t[i - 1], status: 'substituted', heard: tok.word};
      i--;
      j--;
    } else if (dp[i][j] === dp[i - 1][j] + 1) {
      out[i - 1] = {word: t[i - 1], status: 'missed'};
      i--;
    } else {
      j--;
    }
  }
  return out;
}

const TIP = {
  longI: 'Qisqa i va cho‘ziq ii: ship qisqa, sheep cho‘ziq, lablar biroz yon tomonga tortiladi.',
  th: 'th: tilni ustki va pastki tishlar orasiga qo‘ying va havoni chiqaring.',
  v: 'v: ustki tishlarni pastki labga tegizing; w: ikkala labni dumaloq qiling.',
  ae: 'bad, cat dagi a: og‘izni kengroq oching, bed dagi e dan farq qiladi.',
  u: 'full qisqa u, fool cho‘ziq uu: lablarni oldinga cho‘zing.',
  cut: 'cut dagi u qisqa va ochiq, a ga yaqin; cat dagi a dan farqli.',
};

const PAIRS: [string, string, string][] = [
  ['ship', 'sheep', TIP.longI],
  ['live', 'leave', TIP.longI],
  ['sit', 'seat', TIP.longI],
  ['think', 'sink', TIP.th],
  ['three', 'tree', TIP.th],
  ['thank', 'tank', TIP.th],
  ['very', 'wery', TIP.v],
  ['vine', 'wine', TIP.v],
  ['vest', 'west', TIP.v],
  ['bad', 'bed', TIP.ae],
  ['man', 'men', TIP.ae],
  ['full', 'fool', TIP.u],
  ['cut', 'cat', TIP.cut],
];

/** The mouth-position tip for a substitution, from the minimal-pair table or a sound pattern. */
export function pairTip(word: string, heard: string): string | null {
  const pair = PAIRS.find(([a, b]) => (a === word && b === heard) || (a === heard && b === word));
  if (pair) return pair[2];
  if (word.startsWith('th') && /^[stfdz]/.test(heard) && !heard.startsWith('th')) return TIP.th;
  if ((word.startsWith('v') && heard.startsWith('w')) || (word.startsWith('w') && heard.startsWith('v'))) return TIP.v;
  return null;
}

function tipFor(r: WordResult): {rank: number; text: string} | null {
  if (r.status === 'substituted' && r.heard) {
    const pair = pairTip(r.word, r.heard);
    if (pair) return {rank: 0, text: pair};
    return {rank: 1, text: `"${r.word}" so‘zini "${r.heard}" deb eshitdik. Namunani tinglab, sekinroq qayta ayting.`};
  }
  if (r.status === 'missed') return {rank: 2, text: `"${r.word}" eshitilmadi. Har bir so‘zni aniq ayting.`};
  if (r.status === 'unclear') return {rank: 3, text: `"${r.word}" noaniq eshitildi. Balandroq va aniqroq ayting.`};
  return null;
}

/** Word states, the two most useful tips and whether the attempt counts as speaking evidence (70% heard). */
export function summarize(target: string, asr: AsrResult): PronunciationSummary {
  const words = align(target, asr);
  const heard = words.filter(w => w.status === 'heard').length;
  const tips = words
    .map(tipFor)
    .filter((x): x is {rank: number; text: string} => x !== null)
    .sort((a, b) => a.rank - b.rank)
    .map(x => x.text)
    .filter((text, i, all) => all.indexOf(text) === i)
    .slice(0, 2);
  return {words, heard, total: words.length, tips, note: APPROXIMATE_NOTE, countsAsEvidence: words.length > 0 && heard / words.length >= EVIDENCE_SHARE};
}
