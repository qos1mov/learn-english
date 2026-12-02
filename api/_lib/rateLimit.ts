import type {SupabaseClient} from '@supabase/supabase-js';

export const DEFAULT_DAILY_LIMIT = 10;
export const DEFAULT_GLOBAL_DAILY_LIMIT = 5000;

export function dailyLimit(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n >= 1 && n <= 200 ? n : DEFAULT_DAILY_LIMIT;
}

/** Daily cap across all learners, protecting the provider budget (AI_GLOBAL_DAILY_LIMIT). */
export function globalLimit(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n >= 1 && n <= 1_000_000 ? n : DEFAULT_GLOBAL_DAILY_LIMIT;
}

export type Consume =
  | {ok: true; used: number; limit: number; resetsAt: string; ticket: string | null}
  | {ok: false; used: number; limit: number; resetsAt: string}
  | {ok: false; error: 'unavailable' | 'busy'};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parse(data: unknown, limit: number): Consume {
  if (typeof data !== 'object' || data === null) return {ok: false, error: 'unavailable'};
  const d = data as Record<string, unknown>;
  if (d.ok !== true && d.reason === 'global') return {ok: false, error: 'busy'};
  const used = Number(d.used) || 0;
  const lim = Number(d.limit) || limit;
  const resetsAt = typeof d.resets_at === 'string' ? d.resets_at : '';
  if (d.ok !== true) return {ok: false, used, limit: lim, resetsAt};
  const ticket = typeof d.ticket === 'string' && UUID.test(d.ticket) ? d.ticket : null;
  return {ok: true, used, limit: lim, resetsAt, ticket};
}

/**
 * Takes one request from today's allowance with the learner's own token.
 * Prefers le_ai_take (per-user + global cap, returns a refund ticket,
 * supabase/migrations/20261204000000_ai_tickets.sql) and falls back to the older
 * le_ai_consume when that function is not deployed yet. Database-backed, so it
 * holds across serverless instances.
 */
export async function consumeAllowance(client: SupabaseClient, limit: number, global = DEFAULT_GLOBAL_DAILY_LIMIT): Promise<Consume> {
  try {
    const take = await client.rpc('le_ai_take', {p_limit: limit, p_global_limit: global});
    if (!take.error) return parse(take.data, limit);
    const legacy = await client.rpc('le_ai_consume', {p_limit: limit});
    if (legacy.error) return {ok: false, error: 'unavailable'};
    return parse(legacy.data, limit);
  } catch {
    return {ok: false, error: 'unavailable'};
  }
}

export interface RefundArgs {
  /** The learner's client (RLS applies). */
  client: SupabaseClient;
  /** Ticket from le_ai_take, when the new function answered. */
  ticket: string | null;
  userId: string;
  /** Service-role key; only used for the legacy refund path. */
  serviceKey?: string;
  serviceClient: (key: string) => SupabaseClient;
}

/**
 * Best-effort refund when the provider fails after the allowance was taken.
 * With a ticket the learner's own client releases it (no service key needed);
 * otherwise the legacy service-role le_ai_refund is used when configured.
 * Returns true when a refund call succeeded.
 */
export async function refundAllowance(a: RefundArgs): Promise<boolean> {
  try {
    if (a.ticket) {
      const {data, error} = await a.client.rpc('le_ai_release', {p_ticket: a.ticket});
      if (!error && data === true) return true;
    }
    if (a.serviceKey) {
      const {error} = await a.serviceClient(a.serviceKey).rpc('le_ai_refund', {p_user_id: a.userId});
      return !error;
    }
  } catch {
    // Never mask the upstream provider error with a refund error.
  }
  return false;
}
