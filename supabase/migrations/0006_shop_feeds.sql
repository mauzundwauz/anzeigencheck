-- 0006_shop_feeds: open shop lists imported daily, several sources per domain,
-- and an exclusion list for wrong entries.
--
-- Feeds: a cron job on the website (/api/cron/shops) downloads open lists
-- whose licence allows commercial use (first: the Czech Trade Inspection
-- Authority ČOI, "rizikové e-shopy", attribution required) and hands the
-- normalised domains to anzeigencheck_import_feed. The import is a full
-- replace per feed: domains that left the feed are deleted (withdrawn
-- warnings), new ones are added, excluded domains are skipped. A feed that
-- suddenly shrinks by more than half is refused, so a broken download can
-- never wipe the list.
--
-- kind: 'fake' (listed as fraudulent) or 'risky' (listed as risky, e.g.
-- ČOI). The extension words the warning by kind, so the source's meaning
-- is kept.
--
-- Exclusions: when an admin removes a domain, all its rows go and the domain
-- is excluded, so the next import does not bring it back. An admin can lift
-- the exclusion again.
--
-- Invariants (test/shop-feeds-test.sql):
--   S1  a domain can be listed by several sources (one row per source).
--   S2  import adds new domains, keeps present ones and deletes withdrawn
--       ones of that feed only; manual entries and other feeds stay.
--   S3  an import that would drop more than half of a feed with at least
--       20 entries is refused; an empty import is refused.
--   S4  excluded domains are skipped by imports and by admin adds.
--   S5  admin remove deletes every row of the domain and excludes it;
--       unexclude lifts it; both are logged.
--   S6  import_feed is callable by service_role only; anon cannot call any
--       new function; a non-admin gets 42501 from the admin functions.
--   S7  every import is logged in admin_log (action feed_import, counts).
--   S8  fake_shop_list returns kind and feed.

alter table anzeigencheck.fake_shops drop constraint fake_shops_pkey;
alter table anzeigencheck.fake_shops
  add column kind text not null default 'fake' check (kind in ('fake', 'risky')),
  add column feed text check (feed is null or feed ~ '^[a-z0-9_]{2,30}$'),
  add primary key (domain, source);
create index fake_shops_feed_idx on anzeigencheck.fake_shops (feed) where feed is not null;

create table anzeigencheck.shop_exclusions (
  domain text primary key check (domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$'),
  excluded_at timestamptz not null default now(),
  excluded_by uuid references auth.users (id) on delete set null
);
alter table anzeigencheck.shop_exclusions enable row level security;
revoke all on anzeigencheck.shop_exclusions from public, anon, authenticated;

alter table anzeigencheck.admin_log drop constraint admin_log_action_check;
alter table anzeigencheck.admin_log add constraint admin_log_action_check
  check (action in ('gift_pro', 'revoke_pro', 'shop_add', 'shop_remove', 'shop_unexclude', 'feed_import'));

-- Manual adds: one row per (domain, source); excluded domains are skipped.
create or replace function public.anzeigencheck_admin_shop_add(p_domains text[], p_source text, p_source_url text, p_listed_on date)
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
  select distinct d, v_source, v_url, p_listed_on, v_admin
  from unnest(p_domains) as d
  where not exists (select 1 from anzeigencheck.shop_exclusions e where e.domain = d)
  on conflict (domain, source) do update set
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

-- Remove a domain everywhere and keep imports from bringing it back.
create or replace function public.anzeigencheck_admin_shop_remove(p_domain text)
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
    insert into anzeigencheck.shop_exclusions (domain, excluded_by) values (p_domain, v_admin)
    on conflict (domain) do nothing;
    insert into anzeigencheck.admin_log (admin_id, action, detail)
    values (v_admin, 'shop_remove', jsonb_build_object('domain', p_domain));
  end if;
  return v_rows > 0;
end;
$$;

create function public.anzeigencheck_admin_shop_unexclude(p_domain text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := anzeigencheck.require_admin();
  v_rows integer;
begin
  delete from anzeigencheck.shop_exclusions where domain = p_domain;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    insert into anzeigencheck.admin_log (admin_id, action, detail)
    values (v_admin, 'shop_unexclude', jsonb_build_object('domain', p_domain));
  end if;
  return v_rows > 0;
end;
$$;

create function public.anzeigencheck_admin_shop_exclusions(p_limit integer)
returns table (domain text, excluded_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform anzeigencheck.require_admin();
  return query
  select e.domain, e.excluded_at from anzeigencheck.shop_exclusions e
  order by e.excluded_at desc, e.domain
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

drop function public.anzeigencheck_admin_shops(text, integer);
create function public.anzeigencheck_admin_shops(p_query text, p_limit integer)
returns table (domain text, source text, source_url text, listed_on date, added_at timestamptz, kind text, feed text, total bigint)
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
  select f.domain, f.source, f.source_url, f.listed_on, f.added_at, f.kind, f.feed, count(*) over ()
  from anzeigencheck.fake_shops f
  where v_q is null or f.domain ilike v_q or f.source ilike v_q
  order by f.added_at desc, f.domain
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

-- Full replace of one feed. Domains must be normalised by the caller; the
-- table check rejects anything else (and with it the whole import).
create function public.anzeigencheck_import_feed(p_feed text, p_source text, p_source_url text, p_kind text, p_domains text[])
returns table (added integer, removed integer, total integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before integer;
  v_wanted text[];
  v_added integer;
  v_removed integer;
  v_total integer;
begin
  if p_feed is null or p_feed !~ '^[a-z0-9_]{2,30}$' then
    raise exception 'bad feed key' using errcode = '22023';
  end if;
  if p_source is null or length(btrim(p_source)) not between 1 and 100 then
    raise exception 'source required' using errcode = '22023';
  end if;
  select coalesce(array_agg(distinct d), '{}') into v_wanted
  from unnest(coalesce(p_domains, '{}')) as d
  where not exists (select 1 from anzeigencheck.shop_exclusions e where e.domain = d);
  if cardinality(coalesce(p_domains, '{}')) = 0 then
    raise exception 'empty feed' using errcode = '22023';
  end if;

  select count(*) into v_before from anzeigencheck.fake_shops where feed = p_feed;
  if v_before >= 20 and cardinality(v_wanted) * 2 < v_before then
    raise exception 'feed % shrank from % to %, refused', p_feed, v_before, cardinality(v_wanted) using errcode = '22023';
  end if;

  delete from anzeigencheck.fake_shops f
  where f.feed = p_feed and (f.domain <> all (v_wanted) or f.source <> btrim(p_source));
  get diagnostics v_removed = row_count;

  insert into anzeigencheck.fake_shops (domain, source, source_url, kind, feed)
  select d, btrim(p_source), p_source_url, p_kind, p_feed from unnest(v_wanted) as d
  on conflict (domain, source) do nothing;
  get diagnostics v_added = row_count;

  select count(*) into v_total from anzeigencheck.fake_shops where feed = p_feed;
  insert into anzeigencheck.admin_log (admin_id, action, detail)
  values (null, 'feed_import', jsonb_build_object('feed', p_feed, 'source', btrim(p_source),
    'added', v_added, 'removed', v_removed, 'total', v_total));
  return query select v_added, v_removed, v_total;
end;
$$;

drop function public.anzeigencheck_fake_shop_list();
create function public.anzeigencheck_fake_shop_list()
returns table (domain text, source text, source_url text, listed_on date, kind text, feed text)
language sql
stable
security definer
set search_path = ''
as $$
  select f.domain, f.source, f.source_url, f.listed_on, f.kind, f.feed
  from anzeigencheck.fake_shops f
  order by f.domain, f.kind, f.source;
$$;

revoke all on function public.anzeigencheck_admin_shop_unexclude(text) from public, anon;
revoke all on function public.anzeigencheck_admin_shop_exclusions(integer) from public, anon;
revoke all on function public.anzeigencheck_admin_shops(text, integer) from public, anon;
revoke all on function public.anzeigencheck_import_feed(text, text, text, text, text[]) from public, anon, authenticated;
revoke all on function public.anzeigencheck_fake_shop_list() from public, anon, authenticated;
grant execute on function public.anzeigencheck_admin_shop_unexclude(text) to authenticated;
grant execute on function public.anzeigencheck_admin_shop_exclusions(integer) to authenticated;
grant execute on function public.anzeigencheck_admin_shops(text, integer) to authenticated;
grant execute on function public.anzeigencheck_import_feed(text, text, text, text, text[]) to service_role;
grant execute on function public.anzeigencheck_fake_shop_list() to service_role;
