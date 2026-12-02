-- AI allowance tickets and a global daily cap (ROADMAP Phase 1, section 12).
-- Idempotent and non-destructive. Keeps le_ai_consume / le_ai_refund for compatibility.
-- 1) Each consumed request gets a ticket id the server keeps (never sent to the browser).
-- 2) The server releases the ticket with the learner's own token when the provider fails,
--    so a refund no longer depends on the service-role key being configured.
-- 3) A release works once, only for the ticket's owner and only on the same UTC day.
-- 4) A global per-day cap protects the provider budget across all learners.

create table if not exists public.le_ai_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  released boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists le_ai_tickets_user_day on public.le_ai_tickets (user_id, day);
alter table public.le_ai_tickets enable row level security;
revoke all on public.le_ai_tickets from public, anon, authenticated;

create table if not exists public.le_ai_global (
  day date primary key,
  count int not null default 0 check (count >= 0)
);
alter table public.le_ai_global enable row level security;
revoke all on public.le_ai_global from public, anon, authenticated;

create or replace function public.le_ai_take(p_limit int, p_global_limit int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_limit int := least(greatest(coalesce(p_limit, 10), 1), 200);
  v_global int := least(greatest(coalesce(p_global_limit, 5000), 1), 1000000);
  v_day date := (now() at time zone 'utc')::date;
  v_reset timestamptz := ((now() at time zone 'utc')::date + 1)::timestamp at time zone 'utc';
  v_count int;
  v_gcount int;
  v_ticket uuid;
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;

  insert into public.le_ai_global as g (day, count) values (v_day, 1)
  on conflict (day) do update set count = g.count + 1 where g.count < v_global
  returning g.count into v_gcount;
  if v_gcount is null then
    select count into v_count from public.le_ai_usage where user_id = v_uid and day = v_day;
    return jsonb_build_object('ok', false, 'reason', 'global', 'used', coalesce(v_count, 0), 'limit', v_limit, 'resets_at', v_reset);
  end if;

  insert into public.le_ai_usage as u (user_id, day, count) values (v_uid, v_day, 1)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < v_limit
  returning u.count into v_count;
  if v_count is null then
    update public.le_ai_global set count = greatest(count - 1, 0) where day = v_day;
    select count into v_count from public.le_ai_usage where user_id = v_uid and day = v_day;
    return jsonb_build_object('ok', false, 'reason', 'user', 'used', v_count, 'limit', v_limit, 'resets_at', v_reset);
  end if;

  insert into public.le_ai_tickets (user_id, day) values (v_uid, v_day) returning id into v_ticket;
  return jsonb_build_object('ok', true, 'used', v_count, 'limit', v_limit, 'resets_at', v_reset, 'ticket', v_ticket);
end;
$$;

create or replace function public.le_ai_release(p_ticket uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day date;
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;
  if p_ticket is null then
    return false;
  end if;
  update public.le_ai_tickets set released = true
  where id = p_ticket and user_id = v_uid and not released
    and day = (now() at time zone 'utc')::date
  returning day into v_day;
  if v_day is null then
    return false;
  end if;
  update public.le_ai_usage set count = greatest(count - 1, 0) where user_id = v_uid and day = v_day;
  update public.le_ai_global set count = greatest(count - 1, 0) where day = v_day;
  return true;
end;
$$;

revoke all on function public.le_ai_take(int, int) from public, anon;
grant execute on function public.le_ai_take(int, int) to authenticated;
revoke all on function public.le_ai_release(uuid) from public, anon;
grant execute on function public.le_ai_release(uuid) to authenticated;
