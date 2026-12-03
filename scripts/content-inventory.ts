/**
 * Content inventory and validator for LearnEnglish (ROADMAP Phase 0, section 6.2 step 7).
 *
 *   npm run validate:content            human-readable report
 *   npm run validate:content -- --json  machine-readable report
 *   npm run validate:content -- --strict (or STRICT_CLIPS=1) missing clips become errors
 *
 * Counts come from the pulled content release and the compiled course, never from
 * hand-written numbers. Exit code 1 when a hard error is found:
 * duplicate structural IDs, broken item references, identical lessons,
 * duplicate headwords inside one level, manifest entries pointing at missing or
 * empty files, two texts sharing one clip file, and (strict) missing clips.
 */
import './with-snapshot';
import {loadSnapshot} from '../src/test/content';
type ContentLevels = ReturnType<typeof loadSnapshot>['levels'];
import fs from 'node:fs';
import path from 'node:path';
import {spokenTexts} from '../src/content/spoken';
import {normalize} from '../src/lib/clipKey';
import {tracks, hasItem, verbs} from '../src/content/index';
import {agreementIssues, answerKeyIssues, baseVerbSet, duplicateExamples, englishTexts} from '../src/content/qa';

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
const root = process.cwd();
const args = process.argv.slice(2);
const strict = args.includes('--strict') || process.env.STRICT_CLIPS === '1';
const asJson = args.includes('--json');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

const errors: string[] = [];
const warnings: string[] = [];

const levels = LEVELS.map(id => ({
  id,
  data: loadSnapshot().levels[id as keyof ContentLevels] as Json,
}));

// ---------- structural IDs ----------
const owners = new Map<string, string[]>();
function claim(kind: string, id: string, where: string): void {
  const key = `${kind}:${id}`;
  const list = owners.get(key) ?? [];
  list.push(where);
  owners.set(key, list);
}

// ---------- per-level counts ----------
interface LevelRow {
  level: string;
  units: number;
  lessons: number;
  wordEntries: number;
  verbEntries: number;
  uniqueHeadwords: number;
  taughtHeadwords: number;
  newHeadwords: number;
  cumulativeHeadwords: number;
  reading: number;
  listening: number;
  speaking: number;
  writing: number;
  lessonExercises: number;
  examQuestions: number;
  retrievalItems: number;
}

const rows: LevelRow[] = [];
const cumulative = new Set<string>();
const headwordLevel = new Map<string, string>();
const unitLevel = new Map<string, string>();
const untaughtByLevel = new Map<string, string[]>();
const cumulativeTaught = new Set<string>();
const cumulativeTaughtByLevel = new Map<string, number>();
const lessonTokens: {id: string; level: string; signature: string; tokens: Set<string>}[] = [];

function tokens(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[a-z']+/g) ?? []);
}

for (const {id, data} of levels) {
  const L = id.toUpperCase();
  const words: Json[] = data.words ?? [];
  const verbs: Json[] = data.verbs ?? [];
  const units: Json[] = data.units ?? [];
  const lessons: Json[] = units.flatMap((u: Json) => u.lessons ?? []);
  const reentries = new Map<string, string>(((data.reentries ?? []) as Json[]).map((r: Json) => [String(r.headword).trim().toLowerCase(), String(r.from).toUpperCase()]));

  const levelHeadwords = new Set<string>();
  const seenInLevel = new Map<string, number>();
  for (const w of words) {
    const hw = String(w[0]).trim().toLowerCase();
    seenInLevel.set(hw, (seenInLevel.get(hw) ?? 0) + 1);
    levelHeadwords.add(hw);
  }
  for (const v of verbs) {
    const hw = String(v[0]).trim().toLowerCase();
    levelHeadwords.add(hw);
  }
  for (const [hw, n] of seenInLevel) if (n > 1) errors.push(`${L}: headword "${hw}" listed ${n} times in words[]`);

  // Taught = listed in some lesson's newItems AND referenced by at least one exercise of this level.
  // Glossary-only words do not count towards the vocabulary target (ROADMAP 5.2, 6.3).
  const introduced = new Set<string>(lessons.flatMap((l: Json) => (l.newItems ?? []) as string[]));
  const practised = new Set<string>(lessons.flatMap((l: Json) => ((l.exercises ?? []) as Json[]).map((e: Json) => String(e[1]))));
  // Sentence exercises (build, gap, hear, ...) and formulas practise words in context, not by id.
  const sentenceCorpus = lessons
    .flatMap((l: Json) => [l.formula ? JSON.stringify(l.formula) : '', ...((l.exercises ?? []) as Json[]).filter((e: Json) => !(typeof e[1] === 'string' && /^[wv]-/.test(e[1]))).map((e: Json) => JSON.stringify(e))])
    .join(' ');
  const inSentence = (en: string) => new RegExp('(^|[^A-Za-z])' + en.trim().replace(/[.*+?^$(){}|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)', 'i').test(sentenceCorpus);
  const taughtEntry = (id: string, en: string) => introduced.has(id) && (practised.has(id) || inSentence(en));
  const taught = new Set<string>();
  const untaught: string[] = [];
  for (const w of words) {
    const en = String(w[0]);
    const id = 'w-' + en.toLowerCase().replace(/['\u2019]/g, '').replace(/\s+/g, '-');
    if (taughtEntry(id, en)) taught.add(en.trim().toLowerCase()); else untaught.push(en);
  }
  for (const v of verbs) {
    const en = String(v[0]);
    const id = 'v-' + en.replace(/\s+/g, '-');
    if (taughtEntry(id, en)) taught.add(en.trim().toLowerCase()); else untaught.push(en);
  }
  untaughtByLevel.set(L, untaught);
  for (const t of taught) cumulativeTaught.add(t);
  cumulativeTaughtByLevel.set(L, cumulativeTaught.size);

  let added = 0;
  for (const hw of levelHeadwords) {
    if (cumulative.has(hw) && reentries.has(hw)) {
      if (reentries.get(hw) !== headwordLevel.get(hw)) errors.push(`${L}: re-entry "${hw}" says from ${reentries.get(hw)} but it was introduced in ${headwordLevel.get(hw)}`);
    } else if (cumulative.has(hw)) {
      warnings.push(`${L}: headword "${hw}" already introduced in ${headwordLevel.get(hw)} (level leakage / re-entry)`);
    } else {
      cumulative.add(hw);
      headwordLevel.set(hw, L);
      added++;
    }
  }

  for (const u of units) {
    claim('unit', u.id, L);
    unitLevel.set(u.id, L);
    for (const l of u.lessons ?? []) {
      claim('lesson', l.id, L);
      const body = JSON.stringify({f: l.formula ?? null, e: l.exercises ?? []});
      lessonTokens.push({id: l.id, level: L, signature: body, tokens: tokens(body)});
    }
  }
  for (const r of data.reading ?? []) {
    claim('reading', r.id, L);
    for (const q of r.questions ?? []) claim('reading-q', `${r.id}/${q.id}`, L);
  }
  for (const t of data.listening ?? []) claim('listening', t.id, L);
  for (const s of data.speaking ?? []) claim('speaking', s.id, L);
  for (const w of data.writing ?? []) claim('writing', w.id, L);
  for (const q of data.exam?.questions ?? []) claim('exam', `${L}/${q.id}`, L);

  const lessonExercises = lessons.reduce((n: number, l: Json) => n + (l.exercises?.length ?? 0), 0);
  const readingQ = (data.reading ?? []).reduce((n: number, r: Json) => n + (r.questions?.length ?? 0), 0);
  const listeningQ = (data.listening ?? []).reduce((n: number, r: Json) => n + (r.questions?.length ?? 0), 0);
  const examQ = data.exam?.questions?.length ?? 0;

  rows.push({
    level: L,
    units: units.length,
    lessons: lessons.length,
    wordEntries: words.length,
    verbEntries: verbs.length,
    uniqueHeadwords: levelHeadwords.size,
    taughtHeadwords: taught.size,
    newHeadwords: added,
    cumulativeHeadwords: cumulative.size,
    reading: (data.reading ?? []).length,
    listening: (data.listening ?? []).length,
    speaking: (data.speaking ?? []).length,
    writing: (data.writing ?? []).length,
    lessonExercises,
    examQuestions: examQ,
    retrievalItems: lessonExercises + readingQ + listeningQ + examQ,
  });
}

for (const [key, where] of owners) {
  if (where.length > 1) errors.push(`duplicate ${key.replace(':', ' id ')} in ${where.join(', ')}`);
}

// ---------- broken references (compiled course) ----------
let referenceChecks = 0;
for (const track of tracks) {
  for (const unit of track.units) {
    for (const lesson of unit.lessons) {
      for (const item of lesson.newItems) {
        referenceChecks++;
        if (!hasItem(item)) errors.push(`${unitLevel.get(unit.id) ?? '?'} lesson ${lesson.id}: newItems references unknown item "${item}"`);
      }
      for (const ex of lesson.exercises) {
        const ref = 'itemId' in ex ? ex.itemId : 'verbId' in ex ? ex.verbId : undefined;
        if (ref === undefined) continue;
        referenceChecks++;
        if (!hasItem(ref)) errors.push(`${unitLevel.get(unit.id) ?? '?'} lesson ${lesson.id}: ${ex.type} references unknown item "${ref}"`);
      }
    }
  }
}

// ---------- duplicate / near-duplicate lessons ----------
let nearDuplicates = 0;
for (let i = 0; i < lessonTokens.length; i++) {
  for (let j = i + 1; j < lessonTokens.length; j++) {
    const a = lessonTokens[i];
    const b = lessonTokens[j];
    if (a.signature === b.signature) {
      errors.push(`identical lessons: ${a.level}/${a.id} and ${b.level}/${b.id}`);
      continue;
    }
    let inter = 0;
    for (const t of a.tokens) if (b.tokens.has(t)) inter++;
    const union = a.tokens.size + b.tokens.size - inter;
    const jaccard = union === 0 ? 0 : inter / union;
    if (jaccard >= 0.85) {
      nearDuplicates++;
      warnings.push(`near-duplicate lessons (${jaccard.toFixed(2)}): ${a.level}/${a.id} and ${b.level}/${b.id}`);
    }
  }
}

// ---------- language QA: agreement, answer keys, duplicate examples ----------
const baseVerbs = baseVerbSet(verbs);
let agreementChecks = 0;
let agreementErrors = 0;
let answerKeyErrors = 0;
for (const {id, data} of levels) {
  const L = id.toUpperCase();
  for (const {where, text} of englishTexts(data)) {
    agreementChecks++;
    for (const issue of agreementIssues(text, baseVerbs)) {
      agreementErrors++;
      errors.push(`${L} ${where}: agreement ${issue} in "${text}"`);
    }
  }
  for (const issue of answerKeyIssues(data)) {
    answerKeyErrors++;
    errors.push(`${L} ${issue}`);
  }
}
const dupExamples = duplicateExamples(levels.map(l => l.data));
for (const d of dupExamples) warnings.push(`example "${d.text}" is used for ${d.headwords.join(', ')}`);

// ---------- audio: spoken texts vs manifest vs files ----------
const audioDir = path.join(root, 'public/audio/tts');
const manifest = JSON.parse(fs.readFileSync(path.join(audioDir, 'manifest.json'), 'utf8')) as {voice?: string; model?: string; clips: Record<string, string>};
const spoken = spokenTexts();
const spokenKeys = new Set(spoken.map(t => normalize(t)));
const missingClips = spoken.filter(t => !manifest.clips[normalize(t)]);
const orphanEntries = Object.keys(manifest.clips).filter(k => !spokenKeys.has(k));
const diskFiles = fs.readdirSync(audioDir).filter(f => f.endsWith('.mp3'));
const diskSet = new Set(diskFiles);
const referenced = new Set(Object.values(manifest.clips));
const unreferencedFiles = diskFiles.filter(f => !referenced.has(f));
const missingFiles = [...referenced].filter(f => !diskSet.has(f));
const zeroByte = diskFiles.filter(f => fs.statSync(path.join(audioDir, f)).size === 0);
const fileOwners = new Map<string, string[]>();
for (const [k, f] of Object.entries(manifest.clips)) fileOwners.set(f, [...(fileOwners.get(f) ?? []), k]);
const collisions = [...fileOwners].filter(([, ks]) => ks.length > 1);

for (const f of missingFiles) errors.push(`audio: manifest points at missing file ${f}`);
for (const f of zeroByte) errors.push(`audio: zero-byte file ${f}`);
for (const [f, ks] of collisions) errors.push(`audio: ${ks.length} texts share clip ${f}`);
if (missingClips.length > 0) {
  const msg = `audio: ${missingClips.length} spoken text(s) have no clip (first: ${missingClips.slice(0, 5).join(' | ')})`;
  if (strict) errors.push(msg);
  else warnings.push(msg);
}
if (orphanEntries.length > 0) warnings.push(`audio: ${orphanEntries.length} manifest entr(ies) no longer spoken by the app`);
if (unreferencedFiles.length > 0) warnings.push(`audio: ${unreferencedFiles.length} mp3 file(s) not referenced by the manifest`);

const audio = {
  voice: manifest.voice ?? null,
  model: manifest.model ?? null,
  spokenTexts: spoken.length,
  manifestEntries: Object.keys(manifest.clips).length,
  mp3Files: diskFiles.length,
  missingClips: missingClips.length,
  orphanManifestEntries: orphanEntries.length,
  unreferencedFiles: unreferencedFiles.length,
  missingFiles: missingFiles.length,
  zeroByteFiles: zeroByte.length,
  sharedClipFiles: collisions.length,
};

const totals = rows.reduce(
  (t, r) => ({
    units: t.units + r.units,
    lessons: t.lessons + r.lessons,
    reading: t.reading + r.reading,
    listening: t.listening + r.listening,
    speaking: t.speaking + r.speaking,
    writing: t.writing + r.writing,
    retrievalItems: t.retrievalItems + r.retrievalItems,
  }),
  {units: 0, lessons: 0, reading: 0, listening: 0, speaking: 0, writing: 0, retrievalItems: 0},
);


// ROADMAP section 6 targets, parsed from the roadmap table itself (single source of truth).
// Vocabulary is CUMULATIVE TAUGHT headwords (introduced in a lesson and practised); glossary-only
// entries never count (ROADMAP 5.2, 6.3). A level below range is an error once it is enforced:
// listed in ENFORCED_LEVELS (levels whose batch is complete) or with ENFORCE_TARGETS=1.
type Range = {min: number; max: number};
const TARGET_KEYS = ['lessons', 'vocab', 'reading', 'listening', 'speaking', 'writing'] as const;
type TargetKey = (typeof TARGET_KEYS)[number];
function parseRange(cell: string): Range | null {
  const c = cell.replace(/[,\s]/g, '');
  const m = c.match(/^(\d+)[\u2013-](\d+)$/);
  if (m) return {min: Number(m[1]), max: Number(m[2])};
  const openEnded = c.match(/^(\d+)\+$/);
  return openEnded ? {min: Number(openEnded[1]), max: Number.POSITIVE_INFINITY} : null;
}
function roadmapTargets(): Map<string, Record<TargetKey, Range>> {
  const out = new Map<string, Record<TargetKey, Range>>();
  const text = fs.readFileSync(path.resolve(process.cwd(), 'ROADMAP.md'), 'utf8');
  for (const line of text.split('\n')) {
    const cells = line.split('|').map(c => c.trim());
    if (!/^(A1|A2|B1|B2|C1|C2)$/.test(cells[1] ?? '')) continue;
    const ranges = cells.slice(2, 8).map(parseRange);
    if (ranges.length !== 6 || ranges.some(r => r === null) || out.has(cells[1])) continue;
    out.set(cells[1], Object.fromEntries(TARGET_KEYS.map((k, n) => [k, ranges[n] as Range])) as Record<TargetKey, Range>);
  }
  return out;
}
const ENFORCED_LEVELS = new Set<string>(['A1']);
const enforceAll = process.env.ENFORCE_TARGETS === '1';
const targets = roadmapTargets();
if (targets.size !== 6) errors.push('ROADMAP section 6 target table: expected 6 level rows, parsed ' + targets.size);
const targetReport: {level: string; key: TargetKey; actual: number; min: number; max: number; status: 'below' | 'in range' | 'above'}[] = [];
rows.forEach((row, n) => {
  const L = String(levels[n]?.id ?? '').toUpperCase();
  const t = targets.get(L);
  if (!t) return;
  const r = row as unknown as Record<string, number>;
  const actual: Record<TargetKey, number> = {
    lessons: Number(r.lessons ?? 0),
    vocab: cumulativeTaughtByLevel.get(L) ?? 0,
    reading: Number(r.reading ?? 0),
    listening: Number(r.listening ?? 0),
    speaking: Number(r.speaking ?? 0),
    writing: Number(r.writing ?? 0),
  };
  for (const key of TARGET_KEYS) {
    const {min, max} = t[key];
    const status = actual[key] < min ? 'below' : actual[key] > max ? 'above' : 'in range';
    targetReport.push({level: L, key, actual: actual[key], min, max, status});
    if (status === 'below' && (enforceAll || ENFORCED_LEVELS.has(L))) errors.push(L + ': ' + key + ' ' + actual[key] + ' is below the ROADMAP target ' + min + '-' + max);
  }
});

const report = {
  strict,
  levels: rows,
  totals: {...totals, uniqueHeadwords: cumulative.size},
  referenceChecks,
  nearDuplicateLessons: nearDuplicates,
  agreementChecks,
  agreementErrors,
  answerKeyErrors,
  duplicateExamples: dupExamples.length,
  audio,
  errors,
  warnings,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log('Content inventory (measured from the pulled content release)\n');
  console.table(rows);
  for (const [lv, list] of untaughtByLevel) if (list.length) console.log(`${lv}: ${list.length} headword(s) listed but not taught in any lesson: ${list.slice(0, 40).join(', ')}${list.length > 40 ? ' ...' : ''}`);
  console.log('ROADMAP section 6 targets (vocab = cumulative taught headwords):');
  for (const lv of [...new Set(targetReport.map(t => t.level))]) console.log('  ' + lv + ': ' + targetReport.filter(t => t.level === lv).map(t => t.key + ' ' + t.actual + '/' + t.min + '-' + t.max + (t.status === 'in range' ? ' ok' : ' ' + t.status)).join(', '));
  console.log('Totals:', JSON.stringify(report.totals));
  console.log(`Reference checks: ${referenceChecks}, near-duplicate lesson pairs: ${nearDuplicates}`);
  console.log(`Language QA: ${agreementChecks} texts, ${agreementErrors} agreement errors, ${answerKeyErrors} answer-key errors, ${dupExamples.length} reused examples`);
  console.log('Audio:', JSON.stringify(audio));
  console.log(`\nWarnings (${warnings.length}):`);
  for (const w of warnings.slice(0, 60)) console.log('  - ' + w);
  if (warnings.length > 60) console.log(`  ... ${warnings.length - 60} more (use --json)`);
  console.log(`\nErrors (${errors.length}):`);
  for (const e of errors) console.log('  - ' + e);
}

process.exitCode = errors.length > 0 ? 1 : 0;
