-- Learn English: public multi-user schema backed by Supabase Auth.
-- Safe to run more than once.

create table if not exists public.le_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  track_id text not null default 'g1' check (track_id in ('g1', 'g2')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.le_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  doc jsonb not null,
  version int not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.le_profiles enable row level security;
alter table public.le_progress enable row level security;

drop policy if exists "le_profiles_select_own" on public.le_profiles;
create policy "le_profiles_select_own" on public.le_profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "le_profiles_insert_own" on public.le_profiles;
create policy "le_profiles_insert_own" on public.le_profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "le_profiles_update_own" on public.le_profiles;
create policy "le_profiles_update_own" on public.le_profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "le_progress_select_own" on public.le_progress;
create policy "le_progress_select_own" on public.le_progress
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "le_progress_insert_own" on public.le_progress;
create policy "le_progress_insert_own" on public.le_progress
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "le_progress_update_own" on public.le_progress;
create policy "le_progress_update_own" on public.le_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Automatically create a profile row when a user signs up via Supabase Auth.
create or replace function public.le_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_track text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Learner');
  v_track := case when new.raw_user_meta_data ->> 'track_id' = 'g2' then 'g2' else 'g1' end;
  insert into public.le_profiles (id, display_name, track_id)
  values (new.id, v_name, v_track)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_le on auth.users;
create trigger on_auth_user_created_le
  after insert on auth.users
  for each row execute function public.le_handle_new_user();

-- Optimistic-locking progress save for the authenticated user.
create or replace function public.le_save_progress(p_doc jsonb, p_expected_version int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cur_doc jsonb;
  v_cur_ver int;
  v_next_ver int;
begin
  if v_uid is null then
    raise exception 'invalid_session';
  end if;

  select doc, version into v_cur_doc, v_cur_ver
  from public.le_progress
  where user_id = v_uid
  for update;

  if not found then
    if coalesce(p_expected_version, 0) <> 0 then
      return jsonb_build_object('ok', false, 'version', 0, 'doc', null);
    end if;
    insert into public.le_progress (user_id, doc, version, updated_at)
    values (v_uid, p_doc, 1, now());
    return jsonb_build_object('ok', true, 'version', 1);
  end if;

  if v_cur_ver <> coalesce(p_expected_version, 0) then
    return jsonb_build_object('ok', false, 'version', v_cur_ver, 'doc', v_cur_doc);
  end if;

  v_next_ver := v_cur_ver + 1;
  update public.le_progress
  set doc = p_doc, version = v_next_ver, updated_at = now()
  where user_id = v_uid;

  return jsonb_build_object('ok', true, 'version', v_next_ver);
end;
$$;

revoke all on function public.le_save_progress(jsonb, int) from public;
grant execute on function public.le_save_progress(jsonb, int) to authenticated;
