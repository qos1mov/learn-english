-- AI tickets and global cap. Run after 00_harness.sql and every migration. Rolls back.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'd1@example.test', '{"display_name":"Dilnoza"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'd2@example.test', '{"display_name":"Doniyor"}');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', true);
create temp table t_ticket (id uuid) on commit drop;
grant all on t_ticket to authenticated;

do $$ declare r jsonb; begin
  r := public.le_ai_take(2, 3);
  assert (r->>'ok')::boolean and (r->>'used')::int = 1, 'take 1/2';
  assert r ? 'ticket', 'ticket returned';
  insert into t_ticket values ((r->>'ticket')::uuid);
  r := public.le_ai_take(2, 3);
  assert (r->>'ok')::boolean and (r->>'used')::int = 2, 'take 2/2';
  r := public.le_ai_take(2, 3);
  assert not (r->>'ok')::boolean and r->>'reason' = 'user', 'per-user limit reached';
  assert (r->>'used')::int = 2, 'per-user limit leaves count at 2';
end $$;

do $$ declare t uuid; begin
  select id into t from t_ticket;
  assert public.le_ai_release(t), 'owner releases ticket';
  assert not public.le_ai_release(t), 'second release is a no-op';
  assert not public.le_ai_release(gen_random_uuid()), 'unknown ticket is a no-op';
  assert (select count from public.le_ai_usage) = 1, 'release refunds exactly one';
  begin
    perform count(*) from public.le_ai_tickets;
    raise exception 'FAIL: tickets readable';
  exception when insufficient_privilege then null; end;
  begin
    update public.le_ai_global set count = 0;
    raise exception 'FAIL: global counter writable';
  exception when insufficient_privilege then null; end;
end $$;

-- Another learner cannot release D1's ticket.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', true);
do $$ declare t uuid; r jsonb; begin
  r := public.le_ai_take(2, 3);
  assert (r->>'ok')::boolean, 'D2 takes (global now 2/3)';
  r := public.le_ai_take(2, 3);
  assert (r->>'ok')::boolean, 'D2 takes (global now 3/3)';
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', true);
do $$ declare r jsonb; begin
  r := public.le_ai_take(2, 3);
  assert not (r->>'ok')::boolean and r->>'reason' = 'global', 'global cap reached';
  assert (select count from public.le_ai_usage) = 1, 'global refusal does not charge the learner';
end $$;

-- No session and anon refuse.
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  begin perform public.le_ai_take(10, 10); raise exception 'FAIL: take without session';
  exception when raise_exception then if sqlerrm <> 'invalid_session' then raise; end if; end;
end $$;
set local role anon;
do $$ begin
  begin perform public.le_ai_take(10, 10); raise exception 'FAIL: anon can take';
  exception when insufficient_privilege then null; end;
  begin perform public.le_ai_release(gen_random_uuid()); raise exception 'FAIL: anon can release';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'ai_tickets.sql: all assertions passed' as result;
rollback;
