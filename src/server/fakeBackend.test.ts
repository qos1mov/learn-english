import {createFakeBackend} from './fakeBackend';
import {InvalidSession} from './backend';

async function signUp(b: ReturnType<typeof createFakeBackend>, email: string, password = 'password123', displayName = 'Ali', trackId: 'g1' | 'g2' = 'g1') {
  const r = await b.signUp(email, password, displayName, trackId);
  if (!r.ok) throw new Error(`signUp failed: ${r.reason}`);
  return r;
}

describe('fake backend follows the server rules', () => {
  it('registers a user, prevents duplicate emails, and signs in with email + password', async () => {
    const b = createFakeBackend();
    const u = await signUp(b, 'ali@example.com', 'secret12', 'Ali', 'g2');
    expect(u.displayName).toBe('Ali');
    expect(u.trackId).toBe('g2');

    expect(await b.signUp('ali@example.com', 'secret12', 'Ali 2', 'g1')).toMatchObject({ok: false, reason: 'email_taken'});
    expect(await b.signIn('ali@example.com', 'wrong')).toMatchObject({ok: false, reason: 'invalid_credentials'});
    const login = await b.signIn('ali@example.com', 'secret12');
    expect(login.ok).toBe(true);
  });

  it('refuses a save made on top of an old version and returns the newer copy', async () => {
    const b = createFakeBackend();
    const u = await signUp(b, 'ali@example.com');
    const doc = {learnerId: u.userId, xp: 1};
    expect(await b.saveProgress(u.token, doc, 0)).toEqual({ok: true, version: 1});
    expect(await b.saveProgress(u.token, {...doc, xp: 2}, 1)).toEqual({ok: true, version: 2});
    const stale = await b.saveProgress(u.token, {...doc, xp: 99}, 1);
    expect(stale).toEqual({ok: false, version: 2, doc: {learnerId: u.userId, xp: 2}});
    expect(await b.getProgress(u.token)).toEqual({doc: {learnerId: u.userId, xp: 2}, version: 2});
  });

  it('updates the user track on the server', async () => {
    const b = createFakeBackend();
    const u = await signUp(b, 'ali@example.com', 'secret12', 'Ali', 'g1');
    await b.updateTrack(u.token, 'g2');
    const login = await b.signIn('ali@example.com', 'secret12');
    expect(login.ok && login.trackId).toBe('g2');
  });

  it('an unknown or expired token is an InvalidSession', async () => {
    let t = 1_000_000;
    const b = createFakeBackend({now: () => t});
    await expect(b.getProgress('nope')).rejects.toBeInstanceOf(InvalidSession);
    const u = await signUp(b, 'ali@example.com');
    t += 61 * 24 * 3600 * 1000;
    await expect(b.getProgress(u.token)).rejects.toBeInstanceOf(InvalidSession);
  });
});
