/**
 * Proves the database rebuilds the course content exactly, by comparing le_level_content and
 * le_content_manifest with a frozen baseline (docs/content-db/baseline.json).
 * Write the baseline once, while the source files still exist:
 *   CONTENT_BASELINE_WRITE=1 vite-node scripts/content-parity.ts
 * Check a database (psql, or the anon REST API, which also proves RLS read):
 *   CONTENT_DB_URL=... vite-node scripts/content-parity.ts
 *   CONTENT_REST_URL=... CONTENT_ANON_KEY=... vite-node scripts/content-parity.ts
 */
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';

type Json = Record<string, unknown>;
interface Baseline {track: unknown; levels: Record<string, unknown>; banks: Record<string, unknown>; constants: unknown}

const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
const BASELINE = new URL('../docs/content-db/baseline.json', import.meta.url);
const plain = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

if (process.env.CONTENT_BASELINE_WRITE === '1') {
  const {CONSTANTS, ID_BANKS} = await import('./content-banks');
  const source = (name: string): unknown =>
    JSON.parse(readFileSync(new URL(`../src/content/levels/${name}.json`, import.meta.url), 'utf8'));
  const baseline: Baseline = {
    track: source('track'),
    levels: Object.fromEntries(LEVELS.map(id => [id, source(id)])),
    banks: plain(ID_BANKS) as Record<string, unknown>,
    constants: plain(CONSTANTS),
  };
  writeFileSync(BASELINE, JSON.stringify(baseline, null, 2) + '\n');
  console.log('content baseline written');
  process.exit(0);
}

const db = process.env.CONTENT_DB_URL;
const rest = process.env.CONTENT_REST_URL;
const anon = process.env.CONTENT_ANON_KEY;
if (!db && !(rest && anon)) throw new Error('set CONTENT_DB_URL, or CONTENT_REST_URL and CONTENT_ANON_KEY');
const run = (cmd: string, args: string[]): unknown => JSON.parse(execFileSync(cmd, args, {encoding: 'utf8', maxBuffer: 1 << 28}));

/** Calls a read RPC through the public REST API (anon key) or psql. */
const rpc = (fn: string, args: Record<string, string> = {}): unknown =>
  rest && anon
    ? run('curl', ['-sf', '-X', 'POST', '-H', `apikey: ${anon}`, '-H', 'content-type: application/json', '--data', JSON.stringify(args), `${rest}/rest/v1/rpc/${fn}`])
    : run('psql', ['-X', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-d', db!, '-c', `select ${fn}(${Object.values(args).map(v => `'${v}'`).join(', ')})`]);

/** Path of the first difference (object keys in sorted order, arrays in order), or null. */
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
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
      const d = firstDiff((a as Json)[k], (b as Json)[k], `${path}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return Object.is(a, b) ? null : `${path} (${JSON.stringify(a)} vs ${JSON.stringify(b)})`;
}

const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Baseline;
const manifest = rpc('le_content_manifest') as Json;
const banks = (manifest.banks ?? {}) as Record<string, Json[]>;

const checks: [string, unknown, unknown][] = [
  ['track', manifest.track, baseline.track],
  ...LEVELS.map((id): [string, unknown, unknown] => [id, rpc('le_level_content', {p_level: id}), baseline.levels[id]]),
  ...Object.entries(baseline.banks).map(([bank, items]): [string, unknown, unknown] => [`bank ${bank}`, banks[bank], items]),
  ['bank constants', Object.fromEntries((banks.constants ?? []).map(c => [c.id, c.value])), baseline.constants],
];

let failed = 0;
for (const [name, fromDb, expected] of checks) {
  const diff = firstDiff(fromDb, expected, name);
  console.log(diff ? `MISMATCH ${diff}` : `ok ${name}`);
  if (diff) failed++;
}
console.log(failed ? `content parity: ${failed} mismatch(es)` : `content parity: ${checks.length}/${checks.length} identical`);
process.exit(failed ? 1 : 0);
