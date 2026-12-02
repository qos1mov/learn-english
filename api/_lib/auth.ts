import {createClient, type SupabaseClient} from '@supabase/supabase-js';

/** Reads `Authorization: Bearer <token>`. Returns null for anything else. */
export function bearerToken(header: string | null | undefined): string | null {
  if (!header) return null;
  const m = header.match(/^Bearer\s+([A-Za-z0-9._~+/=-]{20,4096})$/);
  return m ? m[1] : null;
}

export interface SupabaseEnv {
  url: string;
  key: string;
}

/** Server-side copies of the public Supabase settings (falls back to the VITE_ names). */
export function supabaseEnv(env: Record<string, string | undefined>): SupabaseEnv | null {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const key = (env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  return url && key ? {url, key} : null;
}

export type ClientFactory = (env: SupabaseEnv, token: string) => SupabaseClient;
export type ServiceClientFactory = (env: SupabaseEnv, serviceRoleKey: string) => SupabaseClient;

/** A Supabase client acting as the learner: RLS and auth.uid() apply to every call it makes. */
export const createUserClient: ClientFactory = (env, token) =>
  createClient(env.url, env.key, {
    auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false},
    global: {headers: {Authorization: `Bearer ${token}`}},
  });

/** A Supabase client using the service_role key (server-only, e.g. for refunding failed AI calls). */
export const createServiceClient: ServiceClientFactory = (env, serviceRoleKey) =>
  createClient(env.url, serviceRoleKey, {
    auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false},
  });

/** Verifies the token with Supabase Auth. Returns the user id, or null when the token is not valid. */
export async function verifyUser(client: SupabaseClient, token: string): Promise<string | null> {
  try {
    const {data, error} = await client.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return data.user.id;
  } catch {
    return null;
  }
}
