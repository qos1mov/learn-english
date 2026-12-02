-- Save-shape validation (ROADMAP Phase 1, section 12). Idempotent; changes no rows.
-- le_save_progress keeps its versioning, size cap and grants, and now also requires
-- the document the client actually saves (src/state/model.ts LearnerProgress):
--   version   : schema version, a number from 1 to 99
--   learnerId : a non-empty string of at most 200 characters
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
  v_schema numeric;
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
  if jsonb_typeof(p_doc -> 'version') is distinct from 'number' then
    raise exception 'invalid_doc' using errcode = '22023';
  end if;
  v_schema := (p_doc ->> 'version')::numeric;
  if v_schema <> trunc(v_schema) or v_schema < 1 or v_schema > 99 then
    raise exception 'invalid_doc' using errcode = '22023';
  end if;
  if jsonb_typeof(p_doc -> 'learnerId') is distinct from 'string'
     or char_length(p_doc ->> 'learnerId') not between 1 and 200 then
    raise exception 'invalid_doc' using errcode = '22023';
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
