/**
 * Content inventory and validator for LearnEnglish (ROADMAP Phase 0, section 6.2 step 7).
 *
 *   npm run validate:content            human-readable report
 *   npm run validate:content -- --json  machine-readable report
 *   npm run validate:content -- --strict (or STRICT_CLIPS=1) missing clips become errors
 *
 * Counts come from src/content/levels/*.json and the compiled course, never from
 * hand-written numbers. Exit code 1 when a hard error is found:
 * duplicate structural IDs, broken item references, identical lessons,
 * duplicate headwords inside one level, manifest entries pointing at missing or
 * empty files, two texts sharing one clip file, and (strict) missing clips.
 */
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
  data: JSON.parse(fs.readFileSync(path.join(root, 'src/content/levels', `${id}.json`), 'utf8')) as Json,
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
  console.log('Content inventory (measured from src/content/levels/*.json)\n');
  console.table(rows);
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
