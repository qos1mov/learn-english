-- Hardening (round 1). Idempotent and non-destructive: no rows are changed or removed.
-- 1) Progress is written only through le_save_progress (optimistic versioning),
--    never by direct insert/update from the client.
drop policy if exists "le_progress_insert_own" on public.le_progress;
drop policy if exists "le_progress_update_own" on public.le_progress;
revoke insert, update, delete on public.le_progress from anon, authenticated;
revoke insert, update, delete on public.le_profiles from anon;
revoke update, delete on public.le_profiles from authenticated;

-- 2) Bounded display names. NOT VALID: existing rows are left alone; new and changed rows are checked.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'le_profiles_display_name_len') then
    alter table public.le_profiles
      add constraint le_profiles_display_name_len check (char_length(display_name) between 1 and 80) not valid;
  end if;
end $$;

create or replace function public.le_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Learner');
  v_name := left(coalesce(nullif(v_name, ''), 'Learner'), 80);
  insert into public.le_profiles (id, display_name, track_id)
  values (new.id, v_name, 'g1')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 3) Versioned save with a payload cap and a shape check.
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
  if p_doc is null or jsonb_typeof(p_doc) <> 'object' then
    raise exception 'invalid_doc' using errcode = '22023';
  end if;
  if pg_column_size(p_doc) > 512000 then
    raise exception 'doc_too_large' using errcode = '54000';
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
    values (v_uid, p_doc, 1, now())
    on conflict (user_id) do nothing;
    if not found then
      select doc, version into v_cur_doc, v_cur_ver from public.le_progress where user_id = v_uid;
      return jsonb_build_object('ok', false, 'version', v_cur_ver, 'doc', v_cur_doc);
    end if;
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

revoke all on function public.le_save_progress(jsonb, int) from public, anon;
grant execute on function public.le_save_progress(jsonb, int) to authenticated;
revoke all on function public.le_handle_new_user() from public, anon, authenticated;
