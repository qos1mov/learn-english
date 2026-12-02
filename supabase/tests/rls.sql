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

-- AI allowance: atomic, per user, capped, not writable directly.
do $$ declare r jsonb; begin
  r := public.le_ai_consume(2); assert (r->>'ok')::boolean and (r->>'used')::int = 1, 'ai 1/2';
  r := public.le_ai_consume(2); assert (r->>'ok')::boolean and (r->>'used')::int = 2, 'ai 2/2';
  r := public.le_ai_consume(2); assert not (r->>'ok')::boolean and (r->>'used')::int = 2, 'ai limit reached';
  assert r ? 'resets_at', 'reset time returned';
  assert (select count from public.le_ai_usage) = 2, 'A reads own usage';
  begin
    update public.le_ai_usage set count = 0;
    raise exception 'FAIL: usage counter writable';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.le_ai_usage (user_id, day, count) values ('00000000-0000-0000-0000-00000000000b', current_date, 0);
    raise exception 'FAIL: usage insert allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.le_ai_refund('00000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: authenticated user can refund own allowance';
  exception when insufficient_privilege then null; end;
end $$;

-- service_role can refund A's failed request, and cannot push count below 0.
set local role service_role;
do $$ begin
  perform public.le_ai_refund('00000000-0000-0000-0000-00000000000a');
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
do $$ begin
  assert (select count from public.le_ai_usage) = 1, 'service_role refund decrements count to 1';
end $$;

-- B's allowance is independent and B sees nothing of A.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
do $$ declare r jsonb; begin
  r := public.le_ai_consume(2); assert (r->>'ok')::boolean and (r->>'used')::int = 1, 'B has its own allowance';
  assert (select count(*) from public.le_ai_usage) = 1, 'B sees only own usage';
  assert (select (doc->>'xp')::int from public.le_progress) = 7, 'B progress untouched by A';
end $$;

-- No session: everything refuses.
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  begin perform public.le_save_progress('{}'::jsonb, 0); raise exception 'FAIL: save without session';
  exception when raise_exception then if sqlerrm <> 'invalid_session' then raise; end if; end;
  begin perform public.le_ai_consume(10); raise exception 'FAIL: consume without session';
  exception when raise_exception then if sqlerrm <> 'invalid_session' then raise; end if; end;
  assert (select count(*) from public.le_progress) = 0, 'no rows without a session';
end $$;

-- anon role cannot call the RPCs at all.
set local role anon;
do $$ begin
  begin perform public.le_save_progress('{}'::jsonb, 0); raise exception 'FAIL: anon can save';
  exception when insufficient_privilege then null; end;
  begin perform public.le_ai_consume(10); raise exception 'FAIL: anon can consume';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'rls.sql: all assertions passed' as result;
rollback;
