-- Course content in the database (content-to-DB move). Idempotent and non-destructive.
-- Every content row belongs to a release; readers get the current release through two RPCs.
-- Ids are the same text ids the app and saved progress already use. Only service_role writes.

create table if not exists public.le_content_release (
  version int primary key,
  published_at timestamptz not null default now(),
  note text,
  is_current boolean not null default false
);
create unique index if not exists le_content_release_one_current on public.le_content_release (is_current) where is_current;

create table if not exists public.le_tracks (
  release int not null references public.le_content_release (version) on delete cascade,
  id text not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, id)
);

create table if not exists public.le_levels (
  release int not null references public.le_content_release (version) on delete cascade,
  id text not null check (id in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2')),
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, id)
);

create table if not exists public.le_units (
  release int not null,
  id text not null,
  level_id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, id),
  foreign key (release, level_id) references public.le_levels (release, id) on delete cascade
);
create index if not exists le_units_level_ord on public.le_units (release, level_id, ord);

create table if not exists public.le_lessons (
  release int not null,
  id text not null,
  unit_id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, id),
  foreign key (release, unit_id) references public.le_units (release, id) on delete cascade
);
create index if not exists le_lessons_unit_ord on public.le_lessons (release, unit_id, ord);

create table if not exists public.le_exercises (
  release int not null,
  lesson_id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, lesson_id, ord),
  foreign key (release, lesson_id) references public.le_lessons (release, id) on delete cascade
);

-- Words and verbs keep their positional tuple shape; headword is derived for lookups.
create table if not exists public.le_words (
  release int not null,
  level_id text not null,
  ord int not null,
  headword text generated always as (body ->> 0) stored,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, level_id, ord),
  foreign key (release, level_id) references public.le_levels (release, id) on delete cascade
);
create index if not exists le_words_headword on public.le_words (release, headword);

create table if not exists public.le_verbs (
  release int not null,
  level_id text not null,
  ord int not null,
  headword text generated always as (body ->> 0) stored,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, level_id, ord),
  foreign key (release, level_id) references public.le_levels (release, id) on delete cascade
);
create index if not exists le_verbs_headword on public.le_verbs (release, headword);

create table if not exists public.le_tasks (
  release int not null,
  level_id text not null,
  skill text not null check (skill in ('reading', 'listening', 'speaking', 'writing', 'pronunciation')),
  id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, level_id, skill, id),
  foreign key (release, level_id) references public.le_levels (release, id) on delete cascade
);
create index if not exists le_tasks_level_skill_ord on public.le_tasks (release, level_id, skill, ord);

create table if not exists public.le_checkpoints (
  release int not null,
  level_id text not null,
  id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, level_id, id),
  foreign key (release, level_id) references public.le_levels (release, id) on delete cascade
);

-- Course-wide banks that are not tied to one level (placement, listening sections, ...).
create table if not exists public.le_bank_items (
  release int not null references public.le_content_release (version) on delete cascade,
  bank text not null,
  id text not null,
  ord int not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (release, bank, id)
);
create index if not exists le_bank_items_bank_ord on public.le_bank_items (release, bank, ord);

create or replace function public.le_content_version() returns int
language sql stable security invoker set search_path = public as $$
  select version from le_content_release where is_current
$$;

create or replace function public.le_task_list(p_release int, p_level text, p_skill text) returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_agg(body order by ord) from le_tasks
  where release = p_release and level_id = p_level and skill = p_skill
$$;

-- Rebuilds one level exactly in the LevelContent shape of src/content/levelSchema.ts.
create or replace function public.le_level_content(p_level text) returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  v int := le_content_version();
  doc jsonb;
  drills jsonb;
  checks jsonb;
begin
  select body into doc from le_levels where release = v and id = p_level;
  if doc is null then return null; end if;
  doc := doc || jsonb_build_object(
    'words', coalesce((select jsonb_agg(body order by ord) from le_words where release = v and level_id = p_level), '[]'::jsonb),
    'verbs', coalesce((select jsonb_agg(body order by ord) from le_verbs where release = v and level_id = p_level), '[]'::jsonb),
    'units', coalesce((
      select jsonb_agg(u.body || jsonb_build_object('lessons', coalesce((
        select jsonb_agg(l.body || jsonb_build_object('exercises', coalesce((
          select jsonb_agg(e.body order by e.ord) from le_exercises e where e.release = v and e.lesson_id = l.id
        ), '[]'::jsonb)) order by l.ord)
        from le_lessons l where l.release = v and l.unit_id = u.id
      ), '[]'::jsonb)) order by u.ord)
      from le_units u where u.release = v and u.level_id = p_level
    ), '[]'::jsonb),
    'reading', coalesce(le_task_list(v, p_level, 'reading'), '[]'::jsonb),
    'listening', coalesce(le_task_list(v, p_level, 'listening'), '[]'::jsonb),
    'speaking', coalesce(le_task_list(v, p_level, 'speaking'), '[]'::jsonb),
    'writing', coalesce(le_task_list(v, p_level, 'writing'), '[]'::jsonb)
  );
  -- Optional keys stay absent when a level has none, exactly as in the source files.
  drills := le_task_list(v, p_level, 'pronunciation');
  checks := (select jsonb_agg(body order by ord) from le_checkpoints where release = v and level_id = p_level);
  if drills is not null then doc := doc || jsonb_build_object('pronunciation', drills); end if;
  if checks is not null then doc := doc || jsonb_build_object('checkpoints', checks); end if;
  return doc;
end $$;

create or replace function public.le_content_manifest() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'version', r.version,
    'track', (select body from le_tracks where release = r.version order by id limit 1),
    'levels', coalesce((select jsonb_agg(id order by ord) from le_levels where release = r.version), '[]'::jsonb),
    'banks', coalesce((
      select jsonb_object_agg(bank, items)
      from (select bank, jsonb_agg(body order by ord) as items from le_bank_items where release = r.version group by bank) b
    ), '{}'::jsonb)
  )
  from le_content_release r where r.is_current
$$;

grant execute on function public.le_content_version() to anon, authenticated, service_role;
grant execute on function public.le_task_list(int, text, text) to anon, authenticated, service_role;
grant execute on function public.le_level_content(text) to anon, authenticated, service_role;
grant execute on function public.le_content_manifest() to anon, authenticated, service_role;

-- Read for everyone (released content only), write for service_role only.
do $$
declare t text;
begin
  foreach t in array array['le_content_release', 'le_tracks', 'le_levels', 'le_units', 'le_lessons', 'le_exercises',
                           'le_words', 'le_verbs', 'le_tasks', 'le_checkpoints', 'le_bank_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'content_read') then
      if t = 'le_content_release' then
        execute format('create policy content_read on public.%I for select to anon, authenticated using (true)', t);
      else
        execute format('create policy content_read on public.%I for select to anon, authenticated using (release <= coalesce(public.le_content_version(), 0))', t);
      end if;
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'content_write') then
      execute format('create policy content_write on public.%I for all to service_role using (true) with check (true)', t);
    end if;
  end loop;
end $$;
