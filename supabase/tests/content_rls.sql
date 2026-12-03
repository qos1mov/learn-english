-- Content tables: anon and authenticated read released content; only service_role writes.
reset role;
set role service_role;
insert into public.le_content_release (version, note) values (0, 'rls test') on conflict (version) do nothing;
insert into public.le_levels (release, id, ord, body) values (0, 'a1', 0, '{"level":"A1"}') on conflict do nothing;
reset role;

set role anon;
do $$
begin
  if (select count(*) from public.le_levels where release = 0) <> 1 then raise exception 'anon cannot read released content'; end if;
  if public.le_content_manifest() is null then raise exception 'anon cannot call le_content_manifest'; end if;
  begin
    insert into public.le_levels (release, id, ord, body) values (0, 'a2', 1, '{}');
    raise exception 'anon insert was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set role authenticated;
do $$
begin
  begin
    update public.le_levels set ord = 5 where release = 0;
    raise exception 'authenticated update was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.le_content_release where version = 0;
    raise exception 'authenticated delete was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set role service_role;
update public.le_levels set ord = 1 where release = 0 and id = 'a1';
delete from public.le_content_release where version = 0;
reset role;

select 'content_rls.sql: all assertions passed' as result;
