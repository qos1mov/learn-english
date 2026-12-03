#!/usr/bin/env bash
# Runs the migrations (twice, to prove idempotency) and every supabase/tests/*.sql check on a throwaway local Postgres.
# Never touches a real Supabase project.
set -euo pipefail
cd "$(dirname "$0")/../.."
DIR=$(mktemp -d /tmp/le-pg.XXXXXX)
PORT=${PGPORT_TEST:-55433}
initdb -D "$DIR/data" -A trust -U postgres >/dev/null
pg_ctl -D "$DIR/data" -o "-k $DIR -p $PORT -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
trap 'pg_ctl -D "$DIR/data" -m fast -w stop >/dev/null; rm -rf "$DIR"' EXIT
PSQL=(psql -X -q -v ON_ERROR_STOP=1 -h "$DIR" -p "$PORT" -U postgres -d postgres)
"${PSQL[@]}" -f supabase/tests/00_harness.sql
for pass in 1 2; do
  for f in supabase/migrations/*.sql; do "${PSQL[@]}" -f "$f"; done
  echo "migrations applied (pass $pass)"
done
URL="postgresql://postgres@/postgres?host=$DIR&port=$PORT"
npx --no-install vite-node scripts/content-seed.ts > "$DIR/seed.sql"
for pass in 1 2; do "${PSQL[@]}" -f "$DIR/seed.sql" >/dev/null; done
echo "content seeded (twice)"
for t in supabase/tests/*.sql; do
  [ "$(basename "$t")" = 00_harness.sql ] && continue
  "${PSQL[@]}" -f "$t"
done
CONTENT_DB_URL="$URL" npx --no-install vite-node scripts/content-parity.ts
