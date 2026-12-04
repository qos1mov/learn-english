import type {TrackId} from '../content/types';
import {getBackend} from '../server/index';
import type {AuthResult} from '../server/backend';
import {getLearnerSession, isSessionValid, setLearnerSession} from './session';

function saveResultSession(r: AuthResult): AuthResult {
  if (!r.ok) return r;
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

export async function signUpWithEmail(email: string, password: string, displayName: string, trackId: TrackId): Promise<AuthResult> {
  const backend = await getBackend();
  const r = await backend.signUp(email, password, displayName, trackId);
  return saveResultSession(r);
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const backend = await getBackend();
  const r = await backend.signIn(email, password);
  return saveResultSession(r);
}

/** Ends the session on the server (best effort) and forgets it here. */
export async function logout(): Promise<void> {
  const s = getLearnerSession();
  setLearnerSession(null);
  if (!s) return;
  try {
    const backend = await getBackend();
    await backend.logout(s.token);
  } catch {
    /* offline: the token expires by itself */
  }
}

/**
 * At start: renews the saved login from the server's copy, so an old saved expiry (sessions
 * saved before logins outlived the 1-hour access token) doesn't log the learner out. Waits at
 * most `timeoutMs`; offline keeps what is saved. Only touches a session that belongs to the
 * same user, and never logs anybody in who wasn't.
 */
export async function restoreSession(timeoutMs = 4000): Promise<void> {
  const saved = getLearnerSession();
  if (!saved) return;
  const work = (async () => {
    const backend = await getBackend();
    if (!backend.restore) return;
    const r = await backend.restore();
    if (r === null) {
      // The server has no login any more: drop the saved one only if it has also run out.
      if (!isSessionValid(getLearnerSession())) setLearnerSession(null);
      return;
    }
    const now = getLearnerSession();
    if (r.ok && now && now.userId === r.userId) saveResultSession(r);
  })().catch(() => {});
  await Promise.race([work, new Promise<void>(res => setTimeout(res, timeoutMs))]);
}
