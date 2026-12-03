/**
 * Proves the database rebuilds the course content exactly: compares le_level_content and the manifest
 * track with src/content/levels/*.json. Usage: CONTENT_DB_URL=... vite-node scripts/content-parity.ts
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {CONSTANTS, ID_BANKS} from './content-banks';

type Json = Record<string, unknown>;

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
const db = process.env.CONTENT_DB_URL;
if (!db) throw new Error('set CONTENT_DB_URL to the database to check');

const query = (sql: string): unknown =>
  JSON.parse(execFileSync('psql', ['-X', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-d', db, '-c', sql], {encoding: 'utf8', maxBuffer: 1 << 28}));

const source = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../src/content/levels/${name}.json`, import.meta.url), 'utf8'));

/** Path of the first difference (object keys compared in sorted order, arrays in order), or null. */
function firstDiff(a: unknown, b: unknown, path: string): string | null {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return `${path} (array vs non-array)`;
    if (a.length !== b.length) return `${path} (length ${a.length} vs ${b.length})`;
    for (let i = 0; i < a.length; i++) {
      const d = firstDiff(a[i], b[i], `${path}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    for (const k of keys) {
      const d = firstDiff((a as Json)[k], (b as Json)[k], `${path}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return Object.is(a, b) ? null : `${path} (${JSON.stringify(a)} vs ${JSON.stringify(b)})`;
}

const checks: [string, unknown, unknown][] = [
  ['track', query("select le_content_manifest() -> 'track'"), source('track')],
  ...LEVELS.map((id): [string, unknown, unknown] => [id, query(`select le_level_content('${id}')`), source(id)]),
];

const banks = (query("select le_content_manifest() -> 'banks'") ?? {}) as Record<string, Json[]>;
const plain = (v: unknown): unknown => JSON.parse(JSON.stringify(v));
for (const [bank, items] of Object.entries(ID_BANKS)) checks.push([`bank ${bank}`, banks[bank], plain(items)]);
checks.push(['bank constants', Object.fromEntries((banks.constants ?? []).map(c => [c.id, c.value])), plain(CONSTANTS)]);

let failed = 0;
for (const [name, fromDb, fromFile] of checks) {
  const diff = firstDiff(fromDb, fromFile, name);
  console.log(diff ? `MISMATCH ${diff}` : `ok ${name}`);
  if (diff) failed++;
}
console.log(failed ? `content parity: ${failed} mismatch(es)` : `content parity: ${checks.length}/${checks.length} identical`);
process.exit(failed ? 1 : 0);
