import {describe, expect, it, vi} from 'vitest';
import {loadRelease, refresh, CONTENT_INVALID_MESSAGE, OFFLINE_MESSAGE, type ReleaseCache} from './repo';
import {content} from './store';
import type {ContentRelease} from './store';
import {LEVEL_IDS} from './levelSchema';

const level = (id: string) => ({level: id.toUpperCase(), units: [{id: `${id}-u1`, lessons: []}]});
const release = (version: number): ContentRelease =>
  ({version, track: {id: 'g1'}, banks: {constants: []}, levels: Object.fromEntries(LEVEL_IDS.map(id => [id, level(id)]))} as unknown as ContentRelease);

function memoryCache(start?: ContentRelease): ReleaseCache & {value?: ContentRelease} {
  const c = {value: start, get: async () => c.value, put: async (r: ContentRelease) => void (c.value = r)};
  return c;
}

/** A fake REST API serving one release; version and broken payloads are configurable. */
function api(version: number, opts: {broken?: boolean; down?: boolean} = {}) {
  const r = release(version);
  return vi.fn(async (url: string, init?: RequestInit) => {
    if (opts.down) throw new TypeError('Failed to fetch');
    const fn = url.split('/rpc/')[1];
    const body = JSON.parse(String(init?.body ?? '{}'));
    const data = fn === 'le_content_version' ? version
      : fn === 'le_content_manifest' ? {version, track: r.track, banks: r.banks}
      : opts.broken ? {nope: true} : r.levels[body.p_level as keyof typeof r.levels];
    return new Response(JSON.stringify(data), {status: 200});
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const remote = {url: 'https://x.supabase.co', key: 'sb_publishable_test'};

describe('content repo', () => {
  it('cache hit serves the cached release and only checks the version in the background', async () => {
    const fetchImpl = api(1);
    const cache = memoryCache(release(1));
    const r = await loadRelease({...remote, fetchImpl, cache});
    expect(r.version).toBe(1);
    expect(content().version).toBe(1);
    await new Promise(res => setTimeout(res, 0));
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls.map(c => String(c[0]).split('/rpc/')[1])).toEqual(['le_content_version']);
  });

  it('cache miss fetches manifest plus six levels and stores them', async () => {
    const fetchImpl = api(3);
    const cache = memoryCache();
    const r = await loadRelease({...remote, fetchImpl, cache});
    expect(r.version).toBe(3);
    expect(Object.keys(r.levels)).toEqual([...LEVEL_IDS]);
    expect(cache.value?.version).toBe(3);
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(7);
  });

  it('a version bump replaces the cached release', async () => {
    const cache = memoryCache(release(1));
    expect(await refresh({...remote, fetchImpl: api(2)}, cache, 1)).toBe(true);
    expect(cache.value?.version).toBe(2);
    expect(await refresh({...remote, fetchImpl: api(2)}, cache, 2)).toBe(false);
  });

  it('rejects an invalid payload with the content_invalid message and does not cache it', async () => {
    const cache = memoryCache();
    await expect(loadRelease({...remote, fetchImpl: api(4, {broken: true}), cache})).rejects.toThrow(CONTENT_INVALID_MESSAGE);
    expect(cache.value).toBeUndefined();
  });

  it('offline with a cached release keeps working', async () => {
    const r = await loadRelease({...remote, fetchImpl: api(1, {down: true}), cache: memoryCache(release(5))});
    expect(r.version).toBe(5);
  });

  it('offline without a cache gives the Uzbek error', async () => {
    await expect(loadRelease({...remote, fetchImpl: api(1, {down: true}), cache: memoryCache()})).rejects.toThrow(OFFLINE_MESSAGE);
  });

  it('no server configured and no cache gives the same honest error', async () => {
    await expect(loadRelease({url: '', key: '', cache: memoryCache()})).rejects.toThrow(OFFLINE_MESSAGE);
  });
});
