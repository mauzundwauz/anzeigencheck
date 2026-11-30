-- 0003_admin: admin area (users, gifted Pro, daily numbers).
--
-- Who is admin: rows in anzeigencheck.admins, added only by hand in the SQL
-- editor (no function can add or remove admins). Every admin function checks
-- auth.uid() against that table inside the database, so the web page is not
-- the only guard.
--
-- Gifted Pro: an admin can give Pro to an account, optionally until a date.
-- It sits next to the Stripe subscription and never touches it; a device is
-- Pro if either the subscription or a running gift says so.
--
-- Daily numbers: consume_check now also counts per day and kind (check, ai,
-- links): allowed, refused and how many devices were active. Only these sums
-- are stored, no device hash, no listing. They are kept so the admin page can
-- show a history (check_usage itself only holds today and yesterday).
--
-- Invariants (test/admin-test.sql):
--   G1  anon cannot call any admin function; an authenticated non-admin gets
--       42501 from every admin function; am_i_admin is false for them and
--       false without a session.
--   G2  an admin sees totals and the user list (search by e-mail, filter by
--       pro / paid / gift).
--   G3  a gift without end date makes the account's devices Pro and shows as
--       plan pro / source gift in my_account.
--   G4  a gift end date in the past is refused; a gift whose end date has
--       passed is free again.
--   G5  revoking a gift makes the account free unless a paid subscription is
--       running; revoking never changes the Stripe fields.
--   G6  gifting to an unknown user raises.
--   G7  every gift and revoke is written to admin_log with the admin's id.
--   G8  consume_check(hash, limit, kind) counts allowed/refused/devices per
--       day and kind; a device counts once per day and kind; the 2-argument
--       version counts as 'check'; an unknown kind is rejected.
--   G9  anon and authenticated can read none of the new tables; only
--       service_role can call consume_check.
--   G10 deleting an auth user removes their admin row.

create table anzeigencheck.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table anzeigencheck.daily_stats (
  day date not null,
  kind text not null check (kind in ('check', 'ai', 'links')),
  allowed integer not null default 0 check (allowed >= 0),
  refused integer not null default 0 check (refused >= 0),
  devices integer not null default 0 check (devices >= 0),
  primary key (day, kind)
);

create table anzeigencheck.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('gift_pro', 'revoke_pro')),
  target_user uuid,
  detail jsonb not null default '{}'::jsonb
);
create index admin_log_at_idx on anzeigencheck.admin_log (at desc);

alter table anzeigencheck.accounts
  add column gift_since timestamptz,
  add column gift_until timestamptz,
  add column gift_note text check (gift_note is null or length(gift_note) <= 200),
  add column gift_by uuid references auth.users (id) on delete set null;

alter table anzeigencheck.admins enable row level security;
alter table anzeigencheck.daily_stats enable row level security;
alter table anzeigencheck.admin_log enable row level security;
revoke all on anzeigencheck.admins, anzeigencheck.daily_stats, anzeigencheck.admin_log from public, anon, authenticated;

-- Pro by subscription or by a running gift (one place, used by all functions).
create function anzeigencheck.has_pro(p_status text, p_gift_since timestamptz, p_gift_until timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select anzeigencheck.is_pro(p_status)
      or (p_gift_since is not null and (p_gift_until is null or p_gift_until > now()))
$$;
revoke all on function anzeigencheck.has_pro(text, timestamptz, timestamptz) from public, anon, authenticated;

-- The caller's user id if they are admin; raises otherwise.
create function anzeigencheck.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from anzeigencheck.admins where user_id = v_user) then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return v_user;
end;
$$;
revoke all on function anzeigencheck.require_admin() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Existing functions, now aware of gifts and daily numbers
-- ---------------------------------------------------------------------------

create or replace function public.anzeigencheck_device_plan(p_device_hash text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (
    select 1
    from anzeigencheck.device_links d
    join anzeigencheck.accounts a on a.user_id = d.user_id
    where d.device_hash = p_device_hash
      and anzeigencheck.has_pro(a.subscription_status, a.gift_since, a.gift_until)
  ) then 'pro' else 'free' end
$$;

drop function public.anzeigencheck_my_account();
create function public.anzeigencheck_my_account()
returns table (
  plan text,
  subscription_status text,
  current_period_end timestamptz,
  stripe_customer_id text,
  devices integer,
  checks_today integer,
  pro_source text,
  gift_until timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
  select
    case when anzeigencheck.has_pro(a.subscription_status, a.gift_since, a.gift_until) then 'pro' else 'free' end,
    coalesce(a.subscription_status, 'none'),
    a.current_period_end,
    a.stripe_customer_id,
    (select count(*)::integer from anzeigencheck.device_links d where d.user_id = v_user),
    (select coalesce(sum(u.count), 0)::integer
       from anzeigencheck.device_links d
       join anzeigencheck.check_usage u on u.device_hash = d.device_hash and u.day = current_date
      where d.user_id = v_user),
    case
      when anzeigencheck.is_pro(a.subscription_status) then 'stripe'
      when anzeigencheck.has_pro(null, a.gift_since, a.gift_until) then 'gift'
    end,
    case when anzeigencheck.has_pro(null, a.gift_since, a.gift_until) then a.gift_until end
  from (select v_user as user_id) me
  left join anzeigencheck.accounts a on a.user_id = me.user_id;
end;
$$;
revoke all on function public.anzeigencheck_my_account() from public, anon;
grant execute on function public.anzeigencheck_my_account() to authenticated;

-- consume_check with kind; the 2-argument version from 0001 counts as 'check'.
create function public.anzeigencheck_consume_check(p_device_hash text, p_limit integer, p_kind text)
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
  if p_kind is null or p_kind not in ('check', 'ai', 'links') then
    raise exception 'invalid kind' using errcode = '22023';
  end if;

  delete from anzeigencheck.check_usage where day < current_date - 1;

  insert into anzeigencheck.check_usage as u (device_hash, day, count)
  values (p_device_hash, current_date, 1)
  on conflict (device_hash, day) do update
    set count = u.count + 1
    where u.count < p_limit
  returning u.count into v_count;

  if v_count is null or v_count > p_limit then
    if v_count is not null then
      update anzeigencheck.check_usage set count = count - 1
        where device_hash = p_device_hash and day = current_date;
    end if;
    select c.count into v_count from anzeigencheck.check_usage c
      where c.device_hash = p_device_hash and c.day = current_date;
    insert into anzeigencheck.daily_stats as s (day, kind, refused) values (current_date, p_kind, 1)
    on conflict (day, kind) do update set refused = s.refused + 1;
    return query select false, coalesce(v_count, 0), 0;
    return;
  end if;

  insert into anzeigencheck.daily_stats as s (day, kind, allowed, devices)
  values (current_date, p_kind, 1, 1)
  on conflict (day, kind) do update
    set allowed = s.allowed + 1,
        devices = s.devices + case when v_count = 1 then 1 else 0 end;

  return query select true, v_count, greatest(p_limit - v_count, 0);
end;
$$;

create or replace function public.anzeigencheck_consume_check(p_device_hash text, p_limit integer)
returns table (allowed boolean, used integer, remaining integer)
language sql
security definer
set search_path = ''
as $$
  select * from public.anzeigencheck_consume_check(p_device_hash, p_limit, 'check')
$$;

revoke all on function public.anzeigencheck_consume_check(text, integer, text) from public, anon, authenticated;
grant execute on function public.anzeigencheck_consume_check(text, integer, text) to service_role;

-- ---------------------------------------------------------------------------
-- Admin functions (authenticated; each one checks the admins table)
-- ---------------------------------------------------------------------------

-- Is the signed-in person admin? Never raises (used to show the admin link).
create function public.anzeigencheck_am_i_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and exists (select 1 from anzeigencheck.admins where user_id = auth.uid())
$$;

create function public.anzeigencheck_admin_overview()
returns table (
  users_total integer,
  users_new_7d integer,
  pro_paid integer,
  pro_gift integer,
  past_due integer,
  devices_linked integer,
  checks_today integer,
  ai_today integer,
  links_today integer,
  refused_today integer,
  active_devices_today integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform anzeigencheck.require_admin();
  return query
  select
    (select count(*)::integer from auth.users),
    (select count(*)::integer from auth.users u where u.created_at > now() - interval '7 days'),
    (select count(*)::integer from anzeigencheck.accounts a where anzeigencheck.is_pro(a.subscription_status)),
    (select count(*)::integer from anzeigencheck.accounts a
       where not anzeigencheck.is_pro(a.subscription_status)
         and anzeigencheck.has_pro(null, a.gift_since, a.gift_until)),
    (select count(*)::integer from anzeigencheck.accounts a where a.subscription_status = 'past_due'),
    (select count(*)::integer from anzeigencheck.device_links),
    (select coalesce(sum(s.allowed), 0)::integer from anzeigencheck.daily_stats s where s.day = current_date and s.kind = 'check'),
    (select coalesce(sum(s.allowed), 0)::integer from anzeigencheck.daily_stats s where s.day = current_date and s.kind = 'ai'),
    (select coalesce(sum(s.allowed), 0)::integer from anzeigencheck.daily_stats s where s.day = current_date and s.kind = 'links'),
    (select coalesce(sum(s.refused), 0)::integer from anzeigencheck.daily_stats s where s.day = current_date),
    (select coalesce(sum(s.devices), 0)::integer from anzeigencheck.daily_stats s where s.day = current_date and s.kind = 'check');
end;
$$;

-- Daily numbers of the last p_days days (1–366), oldest first.
create function public.anzeigencheck_admin_daily(p_days integer)
returns table (day date, kind text, allowed integer, refused integer, devices integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 1), 366);
begin
  perform anzeigencheck.require_admin();
  return query
  select s.day, s.kind, s.allowed, s.refused, s.devices
  from anzeigencheck.daily_stats s
  where s.day > current_date - v_days
  order by s.day, s.kind;
end;
$$;

-- User list: newest first, optional e-mail search and filter
-- ('all', 'pro', 'paid', 'gift'). total is the number of matches.
create function public.anzeigencheck_admin_users(p_query text, p_filter text, p_limit integer, p_offset integer)
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  plan text,
  pro_source text,
  subscription_status text,
  current_period_end timestamptz,
  stripe_customer_id text,
  gift_until timestamptz,
  gift_note text,
  devices integer,
  checks_today integer,
  total integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(coalesce(p_query, '')), '');
  v_filter text := coalesce(p_filter, 'all');
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  perform anzeigencheck.require_admin();
  if v_filter not in ('all', 'pro', 'paid', 'gift') then
    raise exception 'invalid filter' using errcode = '22023';
  end if;
  if v_q is not null then
    v_q := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return query
  with base as (
    select
      u.id,
      u.email::text as email,
      u.created_at,
      u.last_sign_in_at,
      a.subscription_status,
      a.current_period_end,
      a.stripe_customer_id,
      a.gift_since,
      a.gift_until,
      a.gift_note,
      coalesce(anzeigencheck.is_pro(a.subscription_status), false) as paid,
      coalesce(anzeigencheck.has_pro(null, a.gift_since, a.gift_until), false) as gift
    from auth.users u
    left join anzeigencheck.accounts a on a.user_id = u.id
    where (v_q is null or u.email ilike v_q)
  ),
  filtered as (
    select * from base b
    where v_filter = 'all'
       or (v_filter = 'pro' and (b.paid or b.gift))
       or (v_filter = 'paid' and b.paid)
       or (v_filter = 'gift' and b.gift)
  )
  select
    f.id,
    f.email,
    f.created_at,
    f.last_sign_in_at,
    case when f.paid or f.gift then 'pro' else 'free' end,
    case when f.paid then 'stripe' when f.gift then 'gift' end,
    coalesce(f.subscription_status, 'none'),
    f.current_period_end,
    f.stripe_customer_id,
    case when f.gift then f.gift_until end,
    case when f.gift then f.gift_note end,
    (select count(*)::integer from anzeigencheck.device_links d where d.user_id = f.id),
    (select coalesce(sum(c.count), 0)::integer
       from anzeigencheck.device_links d
       join anzeigencheck.check_usage c on c.device_hash = d.device_hash and c.day = current_date
      where d.user_id = f.id),
    (count(*) over ())::integer
  from filtered f
  order by f.created_at desc nulls last, f.id
  limit v_limit offset v_offset;
end;
$$;

-- Gift Pro to an account, optionally until p_until (must be in the future).
-- Giving again replaces end date and note.
create function public.anzeigencheck_admin_gift_pro(p_user_id uuid, p_until timestamptz, p_note text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := anzeigencheck.require_admin();
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if p_user_id is null or not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'unknown user' using errcode = '22023';
  end if;
  if p_until is not null and p_until <= now() then
    raise exception 'end date in the past' using errcode = '22023';
  end if;
  if v_note is not null and length(v_note) > 200 then
    raise exception 'note too long' using errcode = '22023';
  end if;

  insert into anzeigencheck.accounts as a (user_id, gift_since, gift_until, gift_note, gift_by, updated_at)
  values (p_user_id, now(), p_until, v_note, v_admin, now())
  on conflict (user_id) do update set
    gift_since = coalesce(
      case when anzeigencheck.has_pro(null, a.gift_since, a.gift_until) then a.gift_since end,
      now()),
    gift_until = excluded.gift_until,
    gift_note = excluded.gift_note,
    gift_by = excluded.gift_by,
    updated_at = now();

  insert into anzeigencheck.admin_log (admin_id, action, target_user, detail)
  values (v_admin, 'gift_pro', p_user_id, jsonb_build_object('until', p_until, 'note', v_note));
  return true;
end;
$$;

-- End a gift now. Returns false if there was no running gift.
create function public.anzeigencheck_admin_revoke_pro(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := anzeigencheck.require_admin();
  v_rows integer;
begin
  update anzeigencheck.accounts a
     set gift_since = null, gift_until = null, gift_note = null, gift_by = null, updated_at = now()
   where a.user_id = p_user_id and anzeigencheck.has_pro(null, a.gift_since, a.gift_until);
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    insert into anzeigencheck.admin_log (admin_id, action, target_user)
    values (v_admin, 'revoke_pro', p_user_id);
  end if;
  return v_rows > 0;
end;
$$;

-- Latest admin actions with e-mail addresses (as far as the users still exist).
create function public.anzeigencheck_admin_log(p_limit integer)
returns table (at timestamptz, action text, admin_email text, target_email text, detail jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform anzeigencheck.require_admin();
  return query
  select l.at, l.action, ad.email::text, tg.email::text, l.detail
  from anzeigencheck.admin_log l
  left join auth.users ad on ad.id = l.admin_id
  left join auth.users tg on tg.id = l.target_user
  order by l.at desc, l.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
end;
$$;

revoke all on function public.anzeigencheck_am_i_admin() from public, anon;
revoke all on function public.anzeigencheck_admin_overview() from public, anon;
revoke all on function public.anzeigencheck_admin_daily(integer) from public, anon;
revoke all on function public.anzeigencheck_admin_users(text, text, integer, integer) from public, anon;
revoke all on function public.anzeigencheck_admin_gift_pro(uuid, timestamptz, text) from public, anon;
revoke all on function public.anzeigencheck_admin_revoke_pro(uuid) from public, anon;
revoke all on function public.anzeigencheck_admin_log(integer) from public, anon;

grant execute on function public.anzeigencheck_am_i_admin() to authenticated;
grant execute on function public.anzeigencheck_admin_overview() to authenticated;
grant execute on function public.anzeigencheck_admin_daily(integer) to authenticated;
grant execute on function public.anzeigencheck_admin_users(text, text, integer, integer) to authenticated;
grant execute on function public.anzeigencheck_admin_gift_pro(uuid, timestamptz, text) to authenticated;
grant execute on function public.anzeigencheck_admin_revoke_pro(uuid) to authenticated;
grant execute on function public.anzeigencheck_admin_log(integer) to authenticated;
