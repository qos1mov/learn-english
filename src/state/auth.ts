import type {TrackId} from '../content/types';
import {getBackend} from '../server/index';
import type {AuthResult} from '../server/backend';
import {getLearnerSession, setLearnerSession} from './session';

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

export async function switchTrack(trackId: TrackId): Promise<void> {
  const s = getLearnerSession();
  if (!s) return;
  setLearnerSession({...s, trackId});
  try {
    const backend = await getBackend();
    await backend.updateTrack(s.token, trackId);
  } catch {
    /* offline or best effort */
  }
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
