-- 0005_fake_shops: list of known fake shops, with the source of each entry.
--
-- The extension warns when a user opens a shop on this list, and the listing
-- check flags links to it. Only domains are stored (lower case, no "www.",
-- no scheme, no path), each with the source that lists it (e.g. "Watchlist
-- Internet") and optionally its URL and date. The warning always names the
-- source, so Anzeigenlupe never claims "fake shop" on its own authority.
-- Nothing about the users is stored: the extension matches locally against
-- hashes it downloads (see /api/shops).
--
-- Entries are added and removed by admins only (anzeigencheck.admins).
--
-- Invariants (test/fake-shops-test.sql):
--   F1  anon and authenticated cannot read fake_shops; anon cannot call any
--       shop function; an authenticated non-admin gets 42501 from each admin
--       shop function.
--   F2  an admin adds domains with a source; adding a listed domain again
--       updates its source and date instead of duplicating it.
--   F3  invalid domains (scheme, path, "www.", upper case, no dot, too long)
--       are rejected by the table; an empty or overlong source is rejected.
--   F4  every add and remove is written to admin_log with the admin's id.
--   F5  anzeigencheck_fake_shop_list is callable by service_role only and
--       returns domain, source, source_url and listed_on.
--   F6  removing a domain deletes it; removing an unknown domain returns false.

create table anzeigencheck.fake_shops (
  domain text primary key
    check (length(domain) <= 253
       and domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$'
       and domain !~ '^www\.'),
  source text not null check (length(btrim(source)) between 1 and 100),
  source_url text check (source_url is null or (source_url ~ '^https://' and length(source_url) <= 500)),
  listed_on date,
  added_at timestamptz not null default now(),
  added_by uuid references auth.users (id) on delete set null
);

alter table anzeigencheck.fake_shops enable row level security;
revoke all on anzeigencheck.fake_shops from public, anon, authenticated;

alter table anzeigencheck.admin_log drop constraint admin_log_action_check;
alter table anzeigencheck.admin_log add constraint admin_log_action_check
  check (action in ('gift_pro', 'revoke_pro', 'shop_add', 'shop_remove'));

-- Adds (or updates) domains that one source lists. Domains must already be
-- normalised (the website does that); the table check rejects anything else.
-- Returns the number of domains added or updated.
create function public.anzeigencheck_admin_shop_add(p_domains text[], p_source text, p_source_url text, p_listed_on date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := anzeigencheck.require_admin();
  v_source text := btrim(coalesce(p_source, ''));
  v_url text := nullif(btrim(coalesce(p_source_url, '')), '');
  v_rows integer;
begin
  if v_source = '' or length(v_source) > 100 then
    raise exception 'source required' using errcode = '22023';
  end if;
  if p_domains is null or cardinality(p_domains) = 0 or cardinality(p_domains) > 5000 then
    raise exception '1 to 5000 domains' using errcode = '22023';
  end if;

  insert into anzeigencheck.fake_shops as f (domain, source, source_url, listed_on, added_by)
  select distinct d, v_source, v_url, p_listed_on, v_admin from unnest(p_domains) as d
  on conflict (domain) do update set
    source = excluded.source,
    source_url = excluded.source_url,
    listed_on = excluded.listed_on,
    added_by = excluded.added_by,
    added_at = now();
  get diagnostics v_rows = row_count;

  insert into anzeigencheck.admin_log (admin_id, action, detail)
  values (v_admin, 'shop_add', jsonb_build_object('count', v_rows, 'source', v_source,
    'first', (select min(d) from unnest(p_domains) as d)));
  return v_rows;
end;
$$;

create function public.anzeigencheck_admin_shop_remove(p_domain text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := anzeigencheck.require_admin();
  v_rows integer;
begin
  delete from anzeigencheck.fake_shops where domain = p_domain;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    insert into anzeigencheck.admin_log (admin_id, action, detail)
    values (v_admin, 'shop_remove', jsonb_build_object('domain', p_domain));
  end if;
  return v_rows > 0;
end;
$$;

-- Admin list: newest first, optional search in domain and source.
create function public.anzeigencheck_admin_shops(p_query text, p_limit integer)
returns table (domain text, source text, source_url text, listed_on date, added_at timestamptz, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(coalesce(p_query, '')), '');
begin
  perform anzeigencheck.require_admin();
  if v_q is not null then
    v_q := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  return query
  select f.domain, f.source, f.source_url, f.listed_on, f.added_at, count(*) over ()
  from anzeigencheck.fake_shops f
  where v_q is null or f.domain ilike v_q or f.source ilike v_q
  order by f.added_at desc, f.domain
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

-- Whole list for the API (which serves hashes to the extension and checks
-- listing links). service_role only.
create function public.anzeigencheck_fake_shop_list()
returns table (domain text, source text, source_url text, listed_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select f.domain, f.source, f.source_url, f.listed_on from anzeigencheck.fake_shops f order by f.domain;
$$;

revoke all on function public.anzeigencheck_admin_shop_add(text[], text, text, date) from public, anon;
revoke all on function public.anzeigencheck_admin_shop_remove(text) from public, anon;
revoke all on function public.anzeigencheck_admin_shops(text, integer) from public, anon;
revoke all on function public.anzeigencheck_fake_shop_list() from public, anon, authenticated;
grant execute on function public.anzeigencheck_admin_shop_add(text[], text, text, date) to authenticated;
grant execute on function public.anzeigencheck_admin_shop_remove(text) to authenticated;
grant execute on function public.anzeigencheck_admin_shops(text, integer) to authenticated;
grant execute on function public.anzeigencheck_fake_shop_list() to service_role;
