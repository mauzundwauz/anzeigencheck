#!/usr/bin/env bash
# Applies all migrations to an empty PostgreSQL database and runs every
# SQL suite under test/. Connection via libpq variables (PGHOST, PGUSER, ...).
# Each suite must end with a row "ALL OK | t".
set -euo pipefail
cd "$(dirname "$0")/.."

DB="anzeigencheck_test_$$"
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT

# Supabase roles, so grants in migrations work on plain PostgreSQL
psql -q -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
-- minimal Supabase Auth stub: auth.users and auth.uid() from the JWT claim
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key, email text,
  created_at timestamptz not null default now(), last_sign_in_at timestamptz
);
create or replace function auth.uid() returns uuid language sql stable
  as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
SQL

for f in supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" >/dev/null
done

fail=0
for t in test/*-test.sql; do
  out=$(psql -q -At -v ON_ERROR_STOP=1 -d "$DB" -f "$t")
  if [[ "$(tail -n1 <<<"$out")" == "ALL OK|t" ]]; then
    echo "ok   $t"
  else
    echo "FAIL $t"; echo "$out"; fail=1
  fi
done
exit $fail
