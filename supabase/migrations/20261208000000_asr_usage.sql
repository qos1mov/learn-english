-- Speech-to-text (Groq Whisper) daily quotas. Caps stay below the Groq free plan (2000 RPD, 28800 ASD, 7200 ASH).
-- Per learner per Tashkent day: 30 requests, 600 audio seconds. Whole app: 1000 requests, 25000 s per day, 6000 s per hour.
-- Checked with the learner's own session (auth.uid()); tables are not readable or writable by clients.
create table if not exists public.le_asr_usage (
  day date not null,
  user_id uuid not null,
  requests int not null default 0,
  seconds int not null default 0,
  primary key (day, user_id)
);
create table if not exists public.le_asr_global (
  day date primary key,
  requests int not null default 0,
  seconds int not null default 0
);
create table if not exists public.le_asr_hour (
  hour timestamptz primary key,
  seconds int not null default 0
);
create table if not exists public.le_asr_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  day date not null,
  hour timestamptz not null,
  seconds int not null,
  created_at timestamptz not null default now(),
  released boolean not null default false
);

alter table public.le_asr_usage enable row level security;
alter table public.le_asr_global enable row level security;
alter table public.le_asr_hour enable row level security;
alter table public.le_asr_tickets enable row level security;
revoke all on public.le_asr_usage, public.le_asr_global, public.le_asr_hour, public.le_asr_tickets from public, anon, authenticated;

create or replace function public.le_asr_take(p_seconds int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day date := (now() at time zone 'Asia/Tashkent')::date;
  v_hour timestamptz := date_trunc('hour', now());
  g_req int; g_sec int; u_req int; u_sec int; h_sec int;
  v_ticket uuid;
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;
  if p_seconds is null or p_seconds < 1 or p_seconds > 30 then
    raise exception 'invalid_seconds' using errcode = '22023';
  end if;

  -- Fixed lock order (global, user, hour) so concurrent takes cannot deadlock or overspend.
  insert into public.le_asr_global (day) values (v_day) on conflict do nothing;
  select requests, seconds into g_req, g_sec from public.le_asr_global where day = v_day for update;
  insert into public.le_asr_usage (day, user_id) values (v_day, v_uid) on conflict do nothing;
  select requests, seconds into u_req, u_sec from public.le_asr_usage where day = v_day and user_id = v_uid for update;
  insert into public.le_asr_hour (hour) values (v_hour) on conflict do nothing;
  select seconds into h_sec from public.le_asr_hour where hour = v_hour for update;

  if u_req >= 30 or u_sec + p_seconds > 600 then
    return jsonb_build_object('ok', false, 'reason', 'quota_user', 'remaining', greatest(0, 30 - u_req));
  end if;
  if g_req >= 1000 or g_sec + p_seconds > 25000 or h_sec + p_seconds > 6000 then
    return jsonb_build_object('ok', false, 'reason', 'quota_global', 'remaining', greatest(0, 30 - u_req));
  end if;

  update public.le_asr_global set requests = requests + 1, seconds = seconds + p_seconds where day = v_day;
  update public.le_asr_usage set requests = requests + 1, seconds = seconds + p_seconds where day = v_day and user_id = v_uid;
  update public.le_asr_hour set seconds = seconds + p_seconds where hour = v_hour;
  insert into public.le_asr_tickets (user_id, day, hour, seconds) values (v_uid, v_day, v_hour, p_seconds) returning id into v_ticket;
  return jsonb_build_object('ok', true, 'ticket', v_ticket, 'remaining', 30 - u_req - 1);
end $$;

-- Gives back one request when the provider failed. One use per ticket, owner only, within 2 minutes.
create or replace function public.le_asr_refund(p_ticket uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  t_day date; t_hour timestamptz; t_sec int;
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;
  update public.le_asr_tickets set released = true
    where id = p_ticket and user_id = v_uid and not released and created_at > now() - interval '2 minutes'
    returning day, hour, seconds into t_day, t_hour, t_sec;
  if not found then
    return false;
  end if;
  update public.le_asr_usage set requests = greatest(0, requests - 1), seconds = greatest(0, seconds - t_sec) where day = t_day and user_id = v_uid;
  update public.le_asr_global set requests = greatest(0, requests - 1), seconds = greatest(0, seconds - t_sec) where day = t_day;
  update public.le_asr_hour set seconds = greatest(0, seconds - t_sec) where hour = t_hour;
  return true;
end $$;

revoke all on function public.le_asr_take(int) from public, anon;
revoke all on function public.le_asr_refund(uuid) from public, anon;
grant execute on function public.le_asr_take(int) to authenticated;
grant execute on function public.le_asr_refund(uuid) to authenticated;
