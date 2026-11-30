-- 0001_check_usage: daily check limit per device, without storing listings.
--
-- Hosting: this lives in a shared Supabase project (currently WMIT). Everything
-- is therefore namespaced: own schema `anzeigencheck` for the table, and the
-- one function PostgREST must see lives in `public` with the prefix
-- `anzeigencheck_`. Nothing here reads or changes objects of other apps.
--
-- What is stored: an HMAC of the extension's random device id (never the id
-- itself), the day and a counter. No listing data, no IP, no user data.
-- Rows older than yesterday are deleted on every call, so the table only
-- ever holds today's and yesterday's counters.
--
-- Invariants (test/check-usage-test.sql):
--   I1  consume_check counts up to the limit and refuses beyond it.
--   I2  a refused call does not raise the counter.
--   I3  counters are per device and per day.
--   I4  rows older than yesterday disappear on the next call.
--   I5  anon and authenticated can neither read the table nor call the function;
--       only service_role (the API route) can.
--   I6  invalid input (empty hash, limit < 0) is rejected.

create schema if not exists anzeigencheck;
revoke all on schema anzeigencheck from public, anon, authenticated;

create table anzeigencheck.check_usage (
  device_hash text not null check (length(device_hash) between 32 and 128),
  day date not null default current_date,
  count integer not null default 0 check (count >= 0),
  primary key (device_hash, day)
);

alter table anzeigencheck.check_usage enable row level security;
-- no policies: only the security definer function touches this table
revoke all on anzeigencheck.check_usage from public, anon, authenticated;

create function public.anzeigencheck_consume_check(p_device_hash text, p_limit integer)
returns table (allowed boolean, used integer, remaining integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_device_hash is null or length(p_device_hash) < 32 then
    raise exception 'invalid device hash' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 0 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;

  delete from anzeigencheck.check_usage where day < current_date - 1;

  insert into anzeigencheck.check_usage as u (device_hash, day, count)
  values (p_device_hash, current_date, 1)
  on conflict (device_hash, day) do update
    set count = u.count + 1
    where u.count < p_limit
  returning u.count into v_count;

  if v_count is null or v_count > p_limit then
    -- either the conflict update was skipped (limit reached) or limit = 0
    if v_count is not null then
      update anzeigencheck.check_usage set count = count - 1
        where device_hash = p_device_hash and day = current_date;
    end if;
    select c.count into v_count from anzeigencheck.check_usage c
      where c.device_hash = p_device_hash and c.day = current_date;
    return query select false, coalesce(v_count, 0), 0;
    return;
  end if;

  return query select true, v_count, greatest(p_limit - v_count, 0);
end;
$$;

revoke all on function public.anzeigencheck_consume_check(text, integer) from public, anon, authenticated;
grant execute on function public.anzeigencheck_consume_check(text, integer) to service_role;
