import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {setContent, type ContentRelease} from '../content/store';

const RELATIVE = '.cache/content/release.json';

/** Walks up from the working directory, so tests and scripts run from tools/tts find the same file. */
function findSnapshot(): string {
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    const candidate = join(dir, RELATIVE);
    if (existsSync(candidate)) return candidate;
    if (dirname(dir) === dir) throw new Error(`content snapshot missing (${RELATIVE}): run npm run content:pull`);
  }
}

/** Reads the pulled content release (npm run content:pull) and puts it in the store, as the app does at start. */
export function loadSnapshot(): ContentRelease {
  const release = JSON.parse(readFileSync(findSnapshot(), 'utf8')) as ContentRelease;
  setContent(release);
  return release;
}
