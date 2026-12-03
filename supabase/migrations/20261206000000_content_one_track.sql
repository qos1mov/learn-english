-- One track per content release. le_content_manifest reads the track with `limit 1`;
-- this index makes a second track row in the same release fail instead of being ignored.
-- New file on purpose: 20261205000000_content_schema.sql is already applied in production.
create unique index if not exists le_tracks_one_per_release on public.le_tracks (release);
