import type {TrackId} from '../content/types';
import {InvalidSession, ServerError, type AuthResult, type Backend, type SaveResult} from './backend';

/**
 * A stand-in server that runs inside the browser, for `npm run dev` without a
 * Supabase project and for the tests. Never used by a production build.
 */
interface User {
  id: string;
  email: string;
  password: string;
  displayName: string;
  trackId: TrackId;
}
interface Db {
  usersByEmail: Record<string, User>;
  usersById: Record<string, User>;
  progress: Record<string, {doc: unknown; version: number; updatedAt: string}>;
  sessions: Record<string, {userId: string; expiresAt: number}>;
}

function seed(): Db {
  return {usersByEmail: {}, usersById: {}, progress: {}, sessions: {}};
}

export interface FakeOptions {
  /** Keep the fake database in localStorage (dev), so a reload keeps it. */
  persistKey?: string;
  now?: () => number;
  /** Simulate being offline: every call rejects like a failed fetch. */
  offline?: () => boolean;
}

export interface FakeBackend extends Backend {
  /** Tests: look inside. */
  _db(): Db;
  _reset(): void;
}

export function createFakeBackend(opts: FakeOptions = {}): FakeBackend {
  const now = opts.now ?? (() => Date.now());
  let db: Db = load();

  function load(): Db {
    if (opts.persistKey && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(opts.persistKey);
        if (raw) return JSON.parse(raw) as Db;
      } catch {
        /* start fresh */
      }
    }
    return seed();
  }
  function save() {
    if (opts.persistKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(opts.persistKey, JSON.stringify(db));
      } catch {
        /* memory only */
      }
    }
  }
  const clone = <T,>(v: T): T => (v === undefined || v === null ? v : (JSON.parse(JSON.stringify(v)) as T));

  async function gate() {
    await Promise.resolve();
    if (opts.offline?.()) throw new TypeError('Failed to fetch');
  }
  function session(token: string) {
    const s = db.sessions[token];
    if (!s || s.expiresAt <= now()) throw new InvalidSession();
    return s;
  }
  function wrap<A extends unknown[], R>(fn: (...a: A) => R): (...a: A) => Promise<R> {
    return async (...a: A) => {
      await gate();
      const r = fn(...a);
      save();
      return clone(r);
    };
  }
  function issueSession(u: User): AuthResult {
    const token = `fake-${Math.random().toString(36).slice(2)}-${now()}`;
    const expiresAt = now() + 7 * 24 * 3600 * 1000;
    db.sessions[token] = {userId: u.id, expiresAt};
    save();
    return {
      ok: true,
      token,
      userId: u.id,
      email: u.email,
      displayName: u.displayName,
      trackId: u.trackId,
      expiresAt: new Date(expiresAt).toISOString(),
    };
  }

  return {
    kind: 'fake',

    async signUp(email, password, displayName, trackId): Promise<AuthResult> {
      try {
        await gate();
      } catch {
        return {ok: false, reason: 'network'};
      }
      const normEmail = email.trim().toLowerCase();
      if (!normEmail || !normEmail.includes('@')) return {ok: false, reason: 'invalid_email'};
      if (password.length < 6) return {ok: false, reason: 'weak_password'};
      if (db.usersByEmail[normEmail]) return {ok: false, reason: 'email_taken'};
      const id = `u-${Math.random().toString(36).slice(2, 10)}`;
      const u: User = {
        id,
        email: normEmail,
        password,
        displayName: displayName.trim() || normEmail.split('@')[0],
        trackId,
      };
      db.usersByEmail[normEmail] = u;
      db.usersById[id] = u;
      return issueSession(u);
    },

    async signIn(email, password): Promise<AuthResult> {
      try {
        await gate();
      } catch {
        return {ok: false, reason: 'network'};
      }
      const normEmail = email.trim().toLowerCase();
      const u = db.usersByEmail[normEmail];
      if (!u || u.password !== password) return {ok: false, reason: 'invalid_credentials'};
      return issueSession(u);
    },

    logout: wrap((token: string) => {
      delete db.sessions[token];
    }),

    updateTrack: wrap((token: string, trackId: TrackId) => {
      const s = session(token);
      const u = db.usersById[s.userId];
      if (!u) throw new ServerError('unknown_user');
      u.trackId = trackId;
    }),

    getProgress: wrap((token: string) => {
      const s = session(token);
      const row = db.progress[s.userId];
      return row ? {doc: row.doc, version: row.version} : null;
    }),

    saveProgress: wrap((token: string, doc: unknown, expectedVersion: number): SaveResult => {
      const s = session(token);
      const row = db.progress[s.userId];
      const current = row?.version ?? 0;
      if (current !== expectedVersion) return {ok: false, version: current, doc: row?.doc ?? null};
      const version = current + 1;
      db.progress[s.userId] = {doc, version, updatedAt: new Date(now()).toISOString()};
      return {ok: true, version};
    }),

    _db: () => db,
    _reset: () => {
      db = seed();
      save();
    },
  };
}
