/**
 * Builds public/icons/pictures.svg from docs/content-db/picture-map.json: one <symbol id="pic-<name>">
 * per Tabler outline icon, stroked with currentColor, in name order so the output is deterministic.
 */
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';

const TABLER = 'node_modules/@tabler/icons/icons/outline';
const map = JSON.parse(readFileSync('docs/content-db/picture-map.json', 'utf8')) as Record<string, {words: Record<string, string | null>}>;
const icons = [...new Set(Object.values(map).flatMap(e => Object.values(e.words)))].filter((n): n is string => !!n).sort();

/** The drawing inside a Tabler file, without its wrapper, comments and the invisible bounding-box path. */
function drawing(name: string): string {
  return readFileSync(`${TABLER}/${name}.svg`, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const symbols = icons.map(name =>
  `<symbol id="pic-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${drawing(name)}</symbol>`);

mkdirSync('public/icons', {recursive: true});
writeFileSync('public/icons/pictures.svg', `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`);
console.log(`picture sprite: ${icons.length} icons`);
