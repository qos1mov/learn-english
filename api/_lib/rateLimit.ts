import type {SupabaseClient} from '@supabase/supabase-js';

export const DEFAULT_DAILY_LIMIT = 10;

export function dailyLimit(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n >= 1 && n <= 200 ? n : DEFAULT_DAILY_LIMIT;
}

export type Consume =
  | {ok: true; used: number; limit: number; resetsAt: string}
  | {ok: false; used: number; limit: number; resetsAt: string}
  | {ok: false; error: 'unavailable'};

/**
 * Takes one request from today's allowance through the security-definer RPC le_ai_consume,
 * keyed on auth.uid() of the learner's own token (supabase/migrations/20261203000001_ai_usage.sql).
 * Database-backed, so it holds across serverless instances.
 */
export async function consumeAllowance(client: SupabaseClient, limit: number): Promise<Consume> {
  try {
    const {data, error} = await client.rpc('le_ai_consume', {p_limit: limit});
    if (error || typeof data !== 'object' || data === null) return {ok: false, error: 'unavailable'};
    const d = data as Record<string, unknown>;
    const used = Number(d.used) || 0;
    const lim = Number(d.limit) || limit;
    const resetsAt = typeof d.resets_at === 'string' ? d.resets_at : '';
    return d.ok === true ? {ok: true, used, limit: lim, resetsAt} : {ok: false, used, limit: lim, resetsAt};
  } catch {
    return {ok: false, error: 'unavailable'};
  }
}

/** Best-effort refund when the upstream AI provider fails after the allowance was consumed. */
export async function refundAllowance(serviceClient: SupabaseClient, userId: string): Promise<void> {
  try {
    await serviceClient.rpc('le_ai_refund', {p_user_id: userId});
  } catch {
    // Never mask the upstream provider error with a refund error.
  }
}
