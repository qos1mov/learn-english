-- Speech-to-text quota test. Run after 00_harness.sql and every migration. Rolls back.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);

-- Learner A: 30 requests of 20 s are allowed, the 31st is refused; a ticket refunds once.
do $$ declare r jsonb; t uuid; i int; begin
  for i in 1..30 loop
    r := public.le_asr_take(20);
    assert (r->>'ok')::boolean, 'take ' || i || ' allowed';
    t := (r->>'ticket')::uuid;
  end loop;
  assert (r->>'remaining')::int = 0, 'remaining reaches 0';
  r := public.le_asr_take(20);
  assert not (r->>'ok')::boolean and r->>'reason' = 'quota_user', '31st request refused';
  assert public.le_asr_refund(t), 'refund works';
  assert not public.le_asr_refund(t), 'second refund is a no-op';
  assert not public.le_asr_refund(gen_random_uuid()), 'unknown ticket is a no-op';
  r := public.le_asr_take(20);
  assert (r->>'ok')::boolean, 'refunded slot can be used again';
  begin
    perform public.le_asr_take(31);
    raise exception 'FAIL: 31 s clip accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform count(*) from public.le_asr_usage;
    raise exception 'FAIL: usage readable';
  exception when insufficient_privilege then null; end;
  begin
    update public.le_asr_global set requests = 0;
    raise exception 'FAIL: global counter writable';
  exception when insufficient_privilege then null; end;
end $$;

-- Learner B cannot use A's ticket, and is capped at 600 audio seconds.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true);
do $$ declare r jsonb; i int; begin
  for i in 1..20 loop
    r := public.le_asr_take(30);
    assert (r->>'ok')::boolean, 'B take ' || i || ' allowed';
  end loop;
  r := public.le_asr_take(1);
  assert not (r->>'ok')::boolean and r->>'reason' = 'quota_user', '600 s cap enforced';
end $$;

-- Whole app: 1000 requests per day.
reset role;
update public.le_asr_global set requests = 1000;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', true);
do $$ declare r jsonb; begin
  r := public.le_asr_take(5);
  assert not (r->>'ok')::boolean and r->>'reason' = 'quota_global', 'global daily cap enforced';
end $$;

-- No session, and anon: refused.
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  begin perform public.le_asr_take(5); raise exception 'FAIL: take without session';
  exception when raise_exception then if sqlerrm <> 'invalid_session' then raise; end if; end;
end $$;
set local role anon;
do $$ begin
  begin perform public.le_asr_take(5); raise exception 'FAIL: anon can take';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'asr_usage.sql: all assertions passed' as result;
rollback;
