import {setContent, type ContentRelease} from './store';
import {LEVEL_IDS, type LevelContent, type LevelId} from './levelSchema';

export const OFFLINE_MESSAGE = 'Darslarni yuklab bo\u2018lmadi. Internetni tekshiring.';
/** A server-side data fault: never blamed on the learner's connection, never cached. */
export const CONTENT_INVALID_MESSAGE = 'Dars ma\u2019lumotlarida xatolik bor. Keyinroq qayta urinib ko\u2018ring.';

class ContentInvalidError extends Error {}

export interface RepoDeps {
  url?: string;
  key?: string;
  fetchImpl?: typeof fetch;
  cache?: ReleaseCache;
}

/** Where one release is kept between visits (IndexedDB in the browser, a Map in tests). */
export interface ReleaseCache {
  get(): Promise<ContentRelease | undefined>;
  put(release: ContentRelease): Promise<void>;
}

const env = import.meta.env as Record<string, string | undefined>;

/** Runs one request on the single key-value store of the 'le-content' database; undefined when unavailable. */
function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  return new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(undefined);
    const open = indexedDB.open('le-content', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => resolve(undefined);
    open.onsuccess = () => {
      const req = run(open.result.transaction('kv', mode).objectStore('kv'));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => resolve(undefined);
    };
  });
}

/** Keeps only the latest release: one key, overwritten when the version changes. */
export const browserCache: ReleaseCache = {
  get: () => idb<ContentRelease>('readonly', s => s.get('release')),
  put: async release => void (await idb('readwrite', s => s.put(release, 'release'))),
};

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Checks a level down to its exercises: every unit and lesson has an id, every exercise is a [kind, ...] tuple. */
function isLevel(v: unknown): v is LevelContent {
  const l = v as LevelContent | null;
  return !!l && Array.isArray(l.units) && l.units.every(u =>
    isStr(u?.id) && Array.isArray(u.lessons) && u.lessons.every(s =>
      isStr(s?.id) && Array.isArray(s.newItems) && Array.isArray(s.exercises) &&
      s.exercises.every(e => Array.isArray(e) && isStr(e[0]))));
}

function isRelease(v: unknown): v is ContentRelease {
  const r = v as ContentRelease | null;
  return !!r && Number.isInteger(r.version) && !!r.track && typeof r.banks === 'object' && r.banks !== null &&
    LEVEL_IDS.every(id => isLevel(r.levels?.[id]));
}

/** Calls one read RPC through the public REST API with the anon key (RLS allows select only). */
async function rpc(deps: Required<Omit<RepoDeps, 'cache'>>, fn: string, args: object = {}): Promise<unknown> {
  const res = await deps.fetchImpl(`${deps.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {apikey: deps.key, 'content-type': 'application/json'},
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return res.json();
}

/** Fetches the manifest and all six levels in parallel and checks the shape before it is used. */
export async function fetchRelease(deps: Required<Omit<RepoDeps, 'cache'>>): Promise<ContentRelease> {
  const [manifest, ...levels] = await Promise.all([
    rpc(deps, 'le_content_manifest') as Promise<{version: number; track: unknown; banks: Record<string, unknown[]>}>,
    ...LEVEL_IDS.map(id => rpc(deps, 'le_level_content', {p_level: id}) as Promise<LevelContent>),
  ]);
  const release = {
    version: manifest.version,
    track: manifest.track,
    banks: manifest.banks,
    levels: Object.fromEntries(LEVEL_IDS.map((id, i) => [id, levels[i]])) as Record<LevelId, LevelContent>,
  };
  if (!isRelease(release)) throw new ContentInvalidError('content release has an invalid shape');
  return release;
}

/**
 * Loads the course content once, before screens are imported. A cached release is served at once and a newer
 * version is fetched in the background for the next start; with no cache the release is fetched and stored.
 */
export async function loadRelease(deps: RepoDeps = {}): Promise<ContentRelease> {
  const url = (deps.url ?? env.VITE_SUPABASE_URL)?.trim();
  const key = (deps.key ?? env.VITE_SUPABASE_PUBLISHABLE_KEY)?.trim();
  const cache = deps.cache ?? browserCache;
  const cached = await cache.get().catch(() => undefined);
  if (!url || !key) {
    if (cached && isRelease(cached)) return use(cached);
    throw new Error(OFFLINE_MESSAGE);
  }
  const remote = {url, key, fetchImpl: deps.fetchImpl ?? ((input, init) => fetch(input, init))};
  if (cached && isRelease(cached)) {
    void refresh(remote, cache, cached.version);
    return use(cached);
  }
  try {
    const release = await fetchRelease(remote);
    await cache.put(release).catch(() => {});
    return use(release);
  } catch (e) {
    console.error('[content] load failed', e);
    throw new Error(e instanceof ContentInvalidError ? CONTENT_INVALID_MESSAGE : OFFLINE_MESSAGE);
  }
}

/** Stores a newer release for the next start; a failed refresh keeps the cached one. */
export async function refresh(remote: Required<Omit<RepoDeps, 'cache'>>, cache: ReleaseCache, version: number): Promise<boolean> {
  try {
    const latest = (await rpc(remote, 'le_content_version')) as number;
    if (latest === version) return false;
    await cache.put(await fetchRelease(remote));
    return true;
  } catch (e) {
    console.warn('[content] refresh failed', e);
    return false;
  }
}

function use(release: ContentRelease): ContentRelease {
  setContent(release);
  return release;
}
