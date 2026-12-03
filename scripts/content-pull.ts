/**
 * Saves the current content release from the database to .cache/content/release.json (git-ignored),
 * read through the public anon RPCs, so tests and tooling use exactly what learners get.
 * Usage: npm run content:pull (needs VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY).
 */
import {mkdirSync, writeFileSync} from 'node:fs';
import {fetchRelease} from '../src/content/repo';

const url = (process.env.VITE_SUPABASE_URL ?? process.env.CONTENT_REST_URL)?.trim();
const key = (process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.CONTENT_ANON_KEY)?.trim();
if (!url || !key) throw new Error('set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY');

const release = await fetchRelease({url, key, fetchImpl: fetch});
mkdirSync('.cache/content', {recursive: true});
writeFileSync('.cache/content/release.json', JSON.stringify(release));
const units = Object.values(release.levels).reduce((n, l) => n + l.units.length, 0);
console.log(`content release ${release.version}: ${Object.keys(release.levels).length} levels, ${units} units, ${Object.keys(release.banks).length} banks`);
