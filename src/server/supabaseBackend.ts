import {createClient, type Session, type SupabaseClient, type User} from '@supabase/supabase-js';
import type {TrackId} from '../content/types';
import {InvalidSession, NetworkError, ServerError, type AuthResult, type Backend, type SaveResult, type VersionedDoc} from './backend';

/**
 * The live server: Supabase Auth (email + password, no email confirmation
 * required) + le_profiles / le_progress tables with RLS.
 */
export function createSupabaseBackend(url: string, key: string): Backend {
  const client: SupabaseClient = createClient(url, key, {
    auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false},
  });

  async function ensureAuth(): Promise<Session> {
    const {data, error} = await client.auth.getSession();
    if (error) {
      if (isNetworkMsg(error.message)) throw new NetworkError(error.message);
      throw new InvalidSession();
    }
    if (!data.session) throw new InvalidSession();
    return data.session;
  }

  async function readProfile(user: User): Promise<{displayName: string; trackId: TrackId}> {
    const metaName = typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name.trim() : '';
    const metaTrack: TrackId = user.user_metadata?.track_id === 'g2' ? 'g2' : 'g1';
    const fallbackName = metaName || (user.email ? user.email.split('@')[0] : 'Learner');
    try {
      const {data} = await client.from('le_profiles').select('display_name, track_id').eq('id', user.id).maybeSingle();
      if (data) {
        return {
          displayName: String(data.display_name || fallbackName),
          trackId: data.track_id === 'g2' ? 'g2' : 'g1',
        };
      }
    } catch {
      /* fall back to user metadata */
    }
    return {displayName: fallbackName, trackId: metaTrack};
  }

  function toAuthOk(session: Session, user: User, displayName: string, trackId: TrackId): AuthResult {
    const expiresAt = session.expires_at ? new Date(session.expires_at * 1000).toISOString() : new Date(Date.now() + 3600_000).toISOString();
    return {
      ok: true,
      token: session.access_token,
      userId: user.id,
      email: user.email ?? '',
      displayName,
      trackId,
      expiresAt,
    };
  }

  return {
    kind: 'supabase',

    async signUp(email, password, displayName, trackId) {
      const cleanName = displayName.trim() || email.split('@')[0] || 'Learner';
      try {
        const {data, error} = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {data: {display_name: cleanName, track_id: trackId}},
        });
        if (error) return mapAuthError(error.message);
        if (!data.session || !data.user) {
          return {ok: false, reason: 'unknown', message: 'Account created, but no session returned.'};
        }
        return toAuthOk(data.session, data.user, cleanName, trackId);
      } catch (e) {
        return {ok: false, reason: 'network', message: e instanceof Error ? e.message : 'network'};
      }
    },

    async signIn(email, password) {
      try {
        const {data, error} = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) return mapAuthError(error.message);
        if (!data.session || !data.user) return {ok: false, reason: 'invalid_credentials'};
        const profile = await readProfile(data.user);
        return toAuthOk(data.session, data.user, profile.displayName, profile.trackId);
      } catch (e) {
        return {ok: false, reason: 'network', message: e instanceof Error ? e.message : 'network'};
      }
    },

    async logout() {
      try {
        await client.auth.signOut();
      } catch {
        /* best effort */
      }
    },

    async updateTrack(_token, trackId) {
      const s = await ensureAuth();
      const {error} = await client
        .from('le_profiles')
        .update({track_id: trackId, updated_at: new Date().toISOString()})
        .eq('id', s.user.id);
      if (error) {
        if (isNetworkMsg(error.message)) throw new NetworkError(error.message);
        throw new ServerError(error.message);
      }
    },

    async getProgress() {
      const s = await ensureAuth();
      let res;
      try {
        res = await client.from('le_progress').select('doc, version').eq('user_id', s.user.id).maybeSingle();
      } catch (e) {
        throw new NetworkError(e instanceof Error ? e.message : 'network');
      }
      if (res.error) {
        if (isNetworkMsg(res.error.message)) throw new NetworkError(res.error.message);
        if (res.error.code === 'PGRST301' || res.error.message.includes('JWT')) throw new InvalidSession();
        throw new ServerError(res.error.message);
      }
      if (!res.data) return null;
      return {doc: res.data.doc, version: Number(res.data.version) || 0} satisfies VersionedDoc;
    },

    async saveProgress(_token, doc, expectedVersion) {
      await ensureAuth();
      let res;
      try {
        res = await client.rpc('le_save_progress', {p_doc: doc, p_expected_version: expectedVersion});
      } catch (e) {
        throw new NetworkError(e instanceof Error ? e.message : 'network');
      }
      if (res.error) {
        const msg = `${res.error.message ?? ''}`;
        if (msg.includes('invalid_session') || msg.includes('JWT')) throw new InvalidSession();
        if (!res.error.code || isNetworkMsg(msg)) throw new NetworkError(msg);
        throw new ServerError(msg);
      }
      return toSave(res.data);
    },
  };
}

function isNetworkMsg(msg: string | undefined): boolean {
  return Boolean(msg && /fetch|network|timed? ?out|load failed/i.test(msg));
}

function mapAuthError(message: string): AuthResult {
  const m = message.toLowerCase();
  if (isNetworkMsg(m)) return {ok: false, reason: 'network', message};
  if (m.includes('already registered') || m.includes('already exists')) return {ok: false, reason: 'email_taken', message};
  if (m.includes('invalid login credentials')) return {ok: false, reason: 'invalid_credentials', message};
  if (m.includes('password') && (m.includes('short') || m.includes('least') || m.includes('weak'))) return {ok: false, reason: 'weak_password', message};
  if (m.includes('invalid email') || m.includes('unable to validate email')) return {ok: false, reason: 'invalid_email', message};
  return {ok: false, reason: 'unknown', message};
}

function toSave(r: unknown): SaveResult {
  const o = (r ?? {}) as Record<string, unknown>;
  if (o.ok === true) return {ok: true, version: Number(o.version) || 0};
  return {ok: false, version: Number(o.version) || 0, doc: o.doc ?? null};
}
