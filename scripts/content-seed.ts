/**
 * Prints SQL that loads the course content into the content tables as one release, then makes it current.
 * Source: the pulled release (npm run content:pull). A new release: edit the snapshot or the DB, then reseed.
 * Usage: CONTENT_RELEASE=1 vite-node scripts/content-seed.ts > seed.sql; psql "$DB" -v ON_ERROR_STOP=1 -f seed.sql
 * Idempotent: re-running a release replaces its rows.
 */
import {loadSnapshot} from '../src/test/content';
import type {LevelId} from '../src/content/levelSchema';
import {CONSTANTS, ID_BANKS} from './content-banks';

type Json = Record<string, unknown>;

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
const TASK_SKILLS = ['reading', 'listening', 'speaking', 'writing', 'pronunciation'] as const;
const CHILD_KEYS = ['words', 'verbs', 'units', 'checkpoints', ...TASK_SKILLS];

const release = Number(process.env.CONTENT_RELEASE ?? 1);
if (!Number.isInteger(release) || release < 1) throw new Error('CONTENT_RELEASE must be a positive integer');

const snapshot = loadSnapshot();
const read = (name: string): Json => (name === 'track' ? snapshot.track : snapshot.levels[name as LevelId]) as Json;

function jsonb(value: unknown): string {
  const text = JSON.stringify(value);
  if (text.includes('$le$')) throw new Error('content contains the quote tag $le$');
  return `$le$${text}$le$::jsonb`;
}

const text = (s: string) => `'${s.replace(/'/g, "''")}'`;
const omit = (o: Json, keys: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const list = (o: Json, key: string) => (o[key] ?? []) as Json[];

const sql: string[] = [
  'begin;',
  `insert into public.le_content_release (version, note) values (${release}, 'seed from src/content') on conflict (version) do nothing;`,
  `delete from public.le_tracks where release = ${release};`,
  `delete from public.le_levels where release = ${release};`,
];

function insert(table: string, columns: string, rows: string[][]) {
  if (rows.length === 0) return;
  const values = rows.map(r => `(${release}, ${r.join(', ')})`).join(',\n');
  sql.push(`insert into public.${table} (release, ${columns}) values\n${values};`);
}

const track = read('track');
insert('le_tracks', 'id, body', [[text(String(track.id)), jsonb(track)]]);

LEVELS.forEach((id, levelOrd) => {
  const level = read(id);
  const units = list(level, 'units');
  const lessons = units.flatMap(u => list(u, 'lessons').map((l, ord) => ({unit: String(u.id), lesson: l, ord})));
  insert('le_levels', 'id, ord, body', [[text(id), String(levelOrd), jsonb(omit(level, CHILD_KEYS))]]);
  insert('le_words', 'level_id, ord, body', list(level, 'words').map((w, ord) => [text(id), String(ord), jsonb(w)]));
  insert('le_verbs', 'level_id, ord, body', list(level, 'verbs').map((v, ord) => [text(id), String(ord), jsonb(v)]));
  insert('le_units', 'id, level_id, ord, body', units.map((u, ord) => [text(String(u.id)), text(id), String(ord), jsonb(omit(u, ['lessons']))]));
  insert('le_lessons', 'id, unit_id, ord, body', lessons.map(x => [text(String(x.lesson.id)), text(x.unit), String(x.ord), jsonb(omit(x.lesson, ['exercises']))]));
  insert('le_exercises', 'lesson_id, ord, body', lessons.flatMap(x => list(x.lesson, 'exercises').map((e, ord) => [text(String(x.lesson.id)), String(ord), jsonb(e)])));
  for (const skill of TASK_SKILLS) {
    insert('le_tasks', 'level_id, skill, id, ord, body', list(level, skill).map((t, ord) => [text(id), text(skill), text(String(t.id)), String(ord), jsonb(t)]));
  }
  insert('le_checkpoints', 'level_id, id, ord, body', list(level, 'checkpoints').map((c, ord) => [text(id), text(String(c.id)), String(ord), jsonb(c)]));
});

const bankRows = Object.entries(ID_BANKS).flatMap(([bank, items]) =>
  items.map((item, ord) => [text(bank), text(String((item as Json).id)), String(ord), jsonb(item)]));
const constantRows = Object.entries(CONSTANTS).map(([id, value], ord) => [text('constants'), text(id), String(ord), jsonb({id, value})]);
sql.push(`delete from public.le_bank_items where release = ${release};`);
insert('le_bank_items', 'bank, id, ord, body', [...bankRows, ...constantRows]);

sql.push(
  `update public.le_content_release set is_current = false where is_current and version <> ${release};`,
  `update public.le_content_release set is_current = true where version = ${release};`,
  'commit;',
);
console.log(sql.join('\n'));
