-- Per-learner daily AI request counter, used by the server-side feedback API.
-- Clients may read their own counter; only le_ai_consume (security definer) writes it.
create table if not exists public.le_ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count int not null default 0 check (count >= 0),
  primary key (user_id, day)
);

alter table public.le_ai_usage enable row level security;
revoke all on public.le_ai_usage from anon, authenticated;
grant select on public.le_ai_usage to authenticated;

drop policy if exists "le_ai_usage_select_own" on public.le_ai_usage;
create policy "le_ai_usage_select_own" on public.le_ai_usage
  for select to authenticated using (auth.uid() = user_id);

-- Atomically takes one request from today's (UTC) allowance.
-- Returns {ok, used, limit, resets_at}; ok = false when the allowance is used up.
create or replace function public.le_ai_consume(p_limit int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_limit int := least(greatest(coalesce(p_limit, 10), 1), 200);
  v_day date := (now() at time zone 'utc')::date;
  v_count int;
  v_reset timestamptz := ((now() at time zone 'utc')::date + 1)::timestamp at time zone 'utc';
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;

  insert into public.le_ai_usage as u (user_id, day, count)
  values (v_uid, v_day, 1)
  on conflict (user_id, day) do update
    set count = u.count + 1
    where u.count < v_limit
  returning u.count into v_count;

  if v_count is null then
    select count into v_count from public.le_ai_usage where user_id = v_uid and day = v_day;
    return jsonb_build_object('ok', false, 'used', v_count, 'limit', v_limit, 'resets_at', v_reset);
  end if;
  return jsonb_build_object('ok', true, 'used', v_count, 'limit', v_limit, 'resets_at', v_reset);
end;
$$;

revoke all on function public.le_ai_consume(int) from public, anon;
grant execute on function public.le_ai_consume(int) to authenticated;

-- Refunds one request from today's (UTC) allowance when the upstream AI provider fails.
-- Service-role only: learners cannot call this from the browser to reset their own quota.
create or replace function public.le_ai_refund(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
begin
  if p_user_id is null then
    return;
  end if;
  update public.le_ai_usage
  set count = greatest(count - 1, 0)
  where user_id = p_user_id and day = v_day;
end;
$$;

revoke all on function public.le_ai_refund(uuid) from public, anon, authenticated;
grant execute on function public.le_ai_refund(uuid) to service_role;
