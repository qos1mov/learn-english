import {execSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

// Emoji, variation selector, keycap and the check/cross dingbats U+2713-2718.
// Arrows (U+2190-21FF, e.g. the left-right arrow ttsText turns into a pause) are text, not emoji, and are allowed.
const FORBIDDEN = /(?![\u{2190}-\u{21FF}])[\p{Extended_Pictographic}\u{FE0F}\u{20E3}\u{2713}-\u{2718}]/u;
const BINARY = /\.(mp3|wav|ogg|webm|mp4|png|jpe?g|webp|gif|ico|woff2?|ttf|otf|tgz|gz|zip|pdf)$/i;
const SNAPSHOT = '.cache/content/release.json';

/** file:line for every line that holds a forbidden character. */
function hits(file: string, text: string): string[] {
  return text.split('\n').flatMap((line, i) => (FORBIDDEN.test(line) ? [`${file}:${i + 1}`] : []));
}

describe('no emoji anywhere', () => {
  it('tracked text files contain no emoji or check-mark dingbats', () => {
    const files = execSync('git ls-files', {encoding: 'utf8'}).split('\n').filter(f => f && !BINARY.test(f) && existsSync(f));
    const found = files.flatMap(f => hits(f, readFileSync(f, 'utf8')));
    expect(found).toEqual([]);
  });

  it('the pulled content release contains no emoji', () => {
    expect(hits(SNAPSHOT, readFileSync(SNAPSHOT, 'utf8'))).toEqual([]);
  });

  it('the pattern catches an emoji and a check mark but allows arrows', () => {
    expect(FORBIDDEN.test('apple \u{1F34E}')).toBe(true);
    expect(FORBIDDEN.test('done \u2713')).toBe(true);
    expect(FORBIDDEN.test('a \u2192 b')).toBe(false);
    expect(FORBIDDEN.test('a \u2194 b')).toBe(false);
    expect(FORBIDDEN.test('a \u2194\u{FE0F} b')).toBe(true);
  });
});
