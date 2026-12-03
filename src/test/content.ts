import {existsSync, readFileSync} from 'node:fs';
import {setContent, type ContentRelease} from '../content/store';

export const SNAPSHOT = '.cache/content/release.json';

/** Reads the pulled content release (npm run content:pull) and puts it in the store, as the app does at start. */
export function loadSnapshot(): ContentRelease {
  if (!existsSync(SNAPSHOT)) throw new Error(`content snapshot missing (${SNAPSHOT}): run npm run content:pull`);
  const release = JSON.parse(readFileSync(SNAPSHOT, 'utf8')) as ContentRelease;
  setContent(release);
  return release;
}
