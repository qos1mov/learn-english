-- RLS and RPC isolation test. Run after 00_harness.sql and every migration.
-- Fails (non-zero psql exit with ON_ERROR_STOP) on the first broken guarantee. Rolls back.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', '{"display_name":"Aziza"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', '{"display_name":"Bobur"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test', jsonb_build_object('display_name', repeat('x', 300)));

do $$ begin
  assert (select count(*) from public.le_profiles) = 3, 'signup trigger creates profiles';
  assert (select char_length(display_name) from public.le_profiles where id = '00000000-0000-0000-0000-00000000000c') = 80, 'long names truncated to 80';
end $$;

-- Learner B saves first.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$ declare r jsonb; begin
  r := public.le_save_progress('{"version":1,"learnerId":"b","xp":7}'::jsonb, 0);
  assert (r->>'ok')::boolean and (r->>'version')::int = 1, 'B first save';
end $$;

-- Learner A.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ declare r jsonb; begin
  r := public.le_save_progress('{"version":1,"learnerId":"a","xp":1}'::jsonb, 0);
  assert (r->>'ok')::boolean, 'A first save';
  r := public.le_save_progress('{"version":1,"learnerId":"a","xp":2}'::jsonb, 0);
  assert not (r->>'ok')::boolean and (r->>'version')::int = 1, 'stale version is rejected with the current copy';
  assert (r->'doc'->>'learnerId') = 'a', 'conflict returns only my own doc';
  r := public.le_save_progress('{"version":1,"learnerId":"a","xp":2}'::jsonb, 1);
  assert (r->>'ok')::boolean and (r->>'version')::int = 2, 'A second save';

  assert (select count(*) from public.le_progress) = 1, 'A sees only own progress row';
  assert (select count(*) from public.le_progress where user_id = '00000000-0000-0000-0000-00000000000b') = 0, 'A cannot read B progress';
  assert (select count(*) from public.le_profiles) = 1, 'A sees only own profile';
end $$;

do $$ begin
  begin
    insert into public.le_progress (user_id, doc) values ('00000000-0000-0000-0000-00000000000b', '{}');
    raise exception 'FAIL: A inserted a progress row for B';
  exception when insufficient_privilege then null; end;
  begin
    update public.le_progress set doc = '{}' where user_id = '00000000-0000-0000-0000-00000000000b';
    raise exception 'FAIL: A could update B progress';
  exception when insufficient_privilege then null; end;
  begin
    update public.le_progress set version = 999 where user_id = '00000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: direct update bypasses the versioned save';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.le_progress;
    raise exception 'FAIL: A could delete progress';
  exception when insufficient_privilege then null; end;
  begin
    update public.le_profiles set track_id = 'g2';
    raise exception 'FAIL: profile update allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.le_profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000b', 'evil');
    raise exception 'FAIL: A inserted a profile for B';
  exception when insufficient_privilege or unique_violation then null; end;
  begin
    perform public.le_save_progress(jsonb_build_object('version', 1, 'learnerId', 'a', 'blob', repeat(md5(random()::text), 40000)), 2);
    raise exception 'FAIL: oversized doc accepted';
  exception when program_limit_exceeded then null; end;
  begin
    perform public.le_save_progress('{"learnerId":"a","xp":3}'::jsonb, 2);
    raise exception 'FAIL: doc without schema version accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('{"version":0,"learnerId":"a"}'::jsonb, 2);
    raise exception 'FAIL: schema version 0 accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('{"version":"1","learnerId":"a"}'::jsonb, 2);
    raise exception 'FAIL: string schema version accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('{"version":1.5,"learnerId":"a"}'::jsonb, 2);
    raise exception 'FAIL: fractional schema version accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('{"version":1}'::jsonb, 2);
    raise exception 'FAIL: doc without learnerId accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('{"version":1,"learnerId":""}'::jsonb, 2);
    raise exception 'FAIL: empty learnerId accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.le_save_progress('[1,2]'::jsonb, 2);
    raise exception 'FAIL: non-object doc accepted';
  exception when invalid_parameter_value then null; end;
end $$;

-- B sees only its own progress, untouched by A.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$ begin
  assert (select (doc->>'xp')::int from public.le_progress) = 7, 'B progress untouched by A';
end $$;

-- No session: everything refuses.
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  begin perform public.le_save_progress('{}'::jsonb, 0); raise exception 'FAIL: save without session';
  exception when raise_exception then if sqlerrm <> 'invalid_session' then raise; end if; end;
  assert (select count(*) from public.le_progress) = 0, 'no rows without a session';
end $$;

-- anon role cannot call the RPCs at all.
set local role anon;
do $$ begin
  begin perform public.le_save_progress('{}'::jsonb, 0); raise exception 'FAIL: anon can save';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'rls.sql: all assertions passed' as result;
rollback;
