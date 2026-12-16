#!/usr/bin/env bash
# Disposable PostgreSQL cluster. No TCP listener or inherited connection settings.
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
bin="$(pg_config --bindir)"
scratch="$(mktemp -d /tmp/mentorship-delete.XXXXXXXX)"
cleanup() {
  if [[ -f "$scratch/data/postmaster.pid" ]]; then
    "$bin/pg_ctl" -D "$scratch/data" -m immediate -w stop >/dev/null || return
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT

"$bin/initdb" -D "$scratch/data" --no-locale -E UTF8 --auth=trust >"$scratch/init.log"
"$bin/pg_ctl" -D "$scratch/data" -l "$scratch/db.log" \
  -o "-h '' -k $scratch" -w start >/dev/null || { cat "$scratch/db.log"; exit 1; }
psql=(env -i PATH="$PATH" "$bin/psql" -X -q -h "$scratch" -d postgres -v ON_ERROR_STOP=1)
"${psql[@]}" <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(), email text,
  created_at timestamptz default now(), invited_at timestamptz,
  last_sign_in_at timestamptz, deleted_at timestamptz
);
create table auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create function auth.role() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.role', true), '')
$$;
grant usage on schema auth to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text);
alter default privileges in schema public grant all on tables to authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
SQL
for migration in "$repo"/supabase/migrations/*.sql; do
  "${psql[@]}" -f "$migration" >"$scratch/migration.log" 2>&1 || { tail -40 "$scratch/migration.log"; exit 1; }
done
"${psql[@]}" -f "$repo/tests/sql/delete-student.sql" >"$scratch/tests.log" 2>&1 || { tail -40 "$scratch/tests.log"; exit 1; }
echo "Student deletion SQL checks passed."
