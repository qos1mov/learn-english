import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {spokenTexts} from './spoken';
import {normalize} from '../lib/clipKey';

/** Clip keys come from the database content: every spoken text has exactly one clip, and no clip is orphaned. */
describe('clip keys from the content release', () => {
  it('match the audio manifest exactly', () => {
    const manifest = JSON.parse(readFileSync('public/audio/tts/manifest.json', 'utf8')) as {clips: Record<string, unknown>};
    const spoken = new Set(spokenTexts().map(normalize));
    const clips = new Set(Object.keys(manifest.clips).map(normalize));
    expect([...spoken].filter(k => !clips.has(k))).toEqual([]);
    expect([...clips].filter(k => !spoken.has(k))).toEqual([]);
    expect(spoken.size).toBe(clips.size);
  });
});
