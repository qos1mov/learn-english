-- AI was removed from the app by owner decision (2026-12-03): drop its allowance tables and RPCs.
-- Data was backed up before this migration (LearnEnglish-backups/le-public-data-20261203-221927.sql).
-- Idempotent: every overload is looked up, so running it twice is a no-op.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('le_ai_take', 'le_ai_consume', 'le_ai_refund', 'le_ai_release')
  loop
    execute 'drop function if exists ' || f.sig;
  end loop;
end $$;

drop table if exists public.le_ai_tickets;
drop table if exists public.le_ai_usage;
drop table if exists public.le_ai_global;
