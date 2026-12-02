import {createFakeBackend, type FakeBackend} from '../server/fakeBackend';
import {SyncEngine} from './sync';
import {emptyProgress, type LearnerProgress} from './model';
import {getLearnerSession, setLearnerSession, _resetSessionsForTests} from './session';
import {KEYS, _resetStorageForTests} from './storage';
import {streakFromDays} from '../lib/streak';

let local: Record<string, LearnerProgress>;
let offline = false;
let backend: FakeBackend;

function engine() {
  return new SyncEngine({
    backend: async () => backend,
    read: id => local[id] ?? emptyProgress(id, 'g1'),
    write: p => {
      local[p.learnerId] = p;
    },
    debounceMs: 0,
  });
}

async function signIn(email = 'ali@example.com', trackId: 'g1' | 'g2' = 'g1') {
  const r = await backend.signUp(email, 'password123', email.split('@')[0], trackId);
  if (!r.ok) throw new Error(`signup failed: ${r.reason}`);
  setLearnerSession({
    token: r.token,
    userId: r.userId,
    email: r.email,
    displayName: r.displayName,
    trackId: r.trackId,
    expiresAt: r.expiresAt,
  });
  return r;
}

beforeEach(() => {
  localStorage.clear();
  _resetStorageForTests();
  _resetSessionsForTests();
  offline = false;
  backend = createFakeBackend({offline: () => offline});
  local = {};
});

describe('sync engine', () => {
  it('keeps the outbox while offline and sends it when back online', async () => {
    const u = await signIn();
    const e = engine();
    local[u.userId] = {...emptyProgress(u.userId, 'g1'), xp: 18, streak: streakFromDays(['2026-05-01'])};
    offline = true;
    e.markDirty(u.userId);
    await e.flush();
    expect(e.getStatus()).toBe('offline');
    expect(localStorage.getItem(KEYS.outbox(u.userId))).toBe('1');
    expect(backend._db().progress[u.userId]).toBeUndefined();

    offline = false;
    await e.flush();
    expect(e.getStatus()).toBe('synced');
    expect(localStorage.getItem(KEYS.outbox(u.userId))).toBeNull();
    expect((backend._db().progress[u.userId].doc as LearnerProgress).xp).toBe(18);
  });

  it('merges when another phone saved first, then saves the merged copy', async () => {
    const u = await signIn();
    const other = {
      ...emptyProgress(u.userId, 'g1'),
      completed: {'g1-u1-l1': {firstCompleted: '2026-05-01', lastCompleted: '2026-05-01', times: 1, bestAccuracy: 1}},
      streak: streakFromDays(['2026-05-01']),
    };
    await backend.saveProgress(u.token, other, 0);
    local[u.userId] = {
      ...emptyProgress(u.userId, 'g1'),
      completed: {'g1-u2-l1': {firstCompleted: '2026-05-02', lastCompleted: '2026-05-02', times: 1, bestAccuracy: 1}},
      streak: streakFromDays(['2026-05-02']),
    };
    const e = engine();
    e.markDirty(u.userId);
    await e.flush();
    const saved = backend._db().progress[u.userId];
    expect(saved.version).toBe(2);
    expect(Object.keys((saved.doc as LearnerProgress).completed).sort()).toEqual(['g1-u1-l1', 'g1-u2-l1']);
    expect((saved.doc as LearnerProgress).streak.current).toBe(2);
    expect(Object.keys(local[u.userId].completed).sort()).toEqual(['g1-u1-l1', 'g1-u2-l1']);
  });

  it('pull after login brings the server copy into this phone', async () => {
    const u = await signIn('kids@example.com', 'g2');
    await backend.saveProgress(u.token, {...emptyProgress(u.userId, 'g2'), xp: 40}, 0);
    const e = engine();
    await e.pull(u.userId);
    expect(local[u.userId].xp).toBe(40);
    expect(e.getStatus()).toBe('synced');
  });

  it('clears the session when the server no longer accepts it', async () => {
    const u = await signIn();
    await backend.logout(u.token);
    let told = false;
    const e = new SyncEngine({
      backend: async () => backend,
      read: id => local[id] ?? emptyProgress(id, 'g1'),
      write: () => {},
      debounceMs: 0,
      onInvalidSession: () => {
        told = true;
      },
    });
    e.markDirty(u.userId);
    await e.flush();
    expect(getLearnerSession()).toBeNull();
    expect(told).toBe(true);
  });

  it('does nothing for a learner who is not logged in on this phone', async () => {
    await signIn('other@example.com');
    const e = engine();
    e.markDirty('someone-else');
    await e.flush();
    expect(backend._db().progress['someone-else']).toBeUndefined();
    expect(localStorage.getItem(KEYS.outbox('someone-else'))).toBe('1');
  });
});
