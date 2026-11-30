-- 0002_accounts: optional user accounts, Pro subscription and linked devices.
--
-- Free stays account-less (0001: counter per device hash). An account only
-- exists for people who want Pro. What is stored per account:
--   * the Stripe customer/subscription ids and the subscription status,
--   * the HMACs of the extension devices the person linked (never the raw id).
-- Still no listings, no check results, no IPs. E-mail and login live in
-- Supabase Auth (auth.users); deleting the auth user deletes everything here.
--
-- Access: tables have RLS on and no policies. The web app reads the own
-- account via auth.uid() functions (authenticated); the check API and the
-- Stripe webhook use service_role functions. Nothing else.
--
-- Invariants (test/accounts-test.sql):
--   A1  a linked device is "free" without subscription and "pro" while the
--       subscription is active, trialing or past_due; any other status is free.
--   A2  an unknown device is "free".
--   A3  at most 5 devices per account; linking a device again moves it to
--       the new account (the extension can only hold one account).
--   A4  my_account / my_devices show only the caller's own data and today's
--       checks of the own devices; without a session they raise.
--   A5  unlink_device removes only an own device.
--   A6  sync_subscription finds the account by user id or, without one, by
--       Stripe customer id; an unknown user is ignored (returns false).
--   A7  anon can call none of the functions; authenticated only the my_* /
--       unlink ones; link/plan/sync only service_role.
--   A8  deleting the auth user removes account and device links.

create table anzeigencheck.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  subscription_status text not null default 'none'
    check (subscription_status in ('none', 'incomplete', 'incomplete_expired', 'trialing', 'active',
                                   'past_due', 'canceled', 'unpaid', 'paused')),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table anzeigencheck.device_links (
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique check (length(device_hash) between 32 and 128),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index device_links_user_idx on anzeigencheck.device_links (user_id);

alter table anzeigencheck.accounts enable row level security;
alter table anzeigencheck.device_links enable row level security;
revoke all on anzeigencheck.accounts, anzeigencheck.device_links from public, anon, authenticated;

-- Which subscription states count as Pro (one place, used by all functions).
create function anzeigencheck.is_pro(p_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select coalesce(p_status in ('active', 'trialing', 'past_due'), false) $$;
revoke all on function anzeigencheck.is_pro(text) from public, anon, authenticated;

-- service_role: link a device to an account. Returns the account's device count.
create function public.anzeigencheck_link_device(p_user_id uuid, p_device_hash text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_user_id is null then
    raise exception 'missing user' using errcode = '22023';
  end if;
  if p_device_hash is null or length(p_device_hash) < 32 then
    raise exception 'invalid device hash' using errcode = '22023';
  end if;

  if not exists (select 1 from anzeigencheck.device_links where device_hash = p_device_hash and user_id = p_user_id) then
    select count(*) into v_count from anzeigencheck.device_links where user_id = p_user_id;
    if v_count >= 5 then
      raise exception 'device_limit' using errcode = 'P0001';
    end if;
    insert into anzeigencheck.device_links (device_hash, user_id) values (p_device_hash, p_user_id)
    on conflict (device_hash) do update set user_id = excluded.user_id, created_at = now();
  end if;

  insert into anzeigencheck.accounts (user_id) values (p_user_id) on conflict do nothing;
  select count(*) into v_count from anzeigencheck.device_links where user_id = p_user_id;
  return v_count;
end;
$$;

-- service_role: plan of a device for the check API ('pro' or 'free').
create function public.anzeigencheck_device_plan(p_device_hash text)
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
    where d.device_hash = p_device_hash and anzeigencheck.is_pro(a.subscription_status)
  ) then 'pro' else 'free' end
$$;

-- service_role: Stripe webhook writes the subscription state.
create function public.anzeigencheck_sync_subscription(
  p_user_id uuid,
  p_customer_id text,
  p_subscription_id text,
  p_status text,
  p_period_end timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := p_user_id;
begin
  if v_user is null then
    select user_id into v_user from anzeigencheck.accounts where stripe_customer_id = p_customer_id;
  end if;
  if v_user is null or not exists (select 1 from auth.users where id = v_user) then
    return false;
  end if;

  insert into anzeigencheck.accounts as a
    (user_id, stripe_customer_id, stripe_subscription_id, subscription_status, current_period_end, updated_at)
  values (v_user, p_customer_id, p_subscription_id, coalesce(p_status, 'none'), p_period_end, now())
  on conflict (user_id) do update set
    stripe_customer_id = coalesce(excluded.stripe_customer_id, a.stripe_customer_id),
    stripe_subscription_id = coalesce(excluded.stripe_subscription_id, a.stripe_subscription_id),
    subscription_status = excluded.subscription_status,
    current_period_end = excluded.current_period_end,
    updated_at = now();
  return true;
end;
$$;

-- authenticated: the own account for the dashboard.
create function public.anzeigencheck_my_account()
returns table (
  plan text,
  subscription_status text,
  current_period_end timestamptz,
  stripe_customer_id text,
  devices integer,
  checks_today integer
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
    case when anzeigencheck.is_pro(a.subscription_status) then 'pro' else 'free' end,
    coalesce(a.subscription_status, 'none'),
    a.current_period_end,
    a.stripe_customer_id,
    (select count(*)::integer from anzeigencheck.device_links d where d.user_id = v_user),
    (select coalesce(sum(u.count), 0)::integer
       from anzeigencheck.device_links d
       join anzeigencheck.check_usage u on u.device_hash = d.device_hash and u.day = current_date
      where d.user_id = v_user)
  from (select v_user as user_id) me
  left join anzeigencheck.accounts a on a.user_id = me.user_id;
end;
$$;

-- authenticated: the own devices (no hashes leave the database).
create function public.anzeigencheck_my_devices()
returns table (id uuid, linked_at timestamptz, checks_today integer)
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
  select d.id, d.created_at, coalesce(u.count, 0)
  from anzeigencheck.device_links d
  left join anzeigencheck.check_usage u on u.device_hash = d.device_hash and u.day = current_date
  where d.user_id = v_user
  order by d.created_at;
end;
$$;

-- authenticated: remove an own device.
create function public.anzeigencheck_unlink_device(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_rows integer;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from anzeigencheck.device_links where id = p_id and user_id = v_user;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$$;

revoke all on function public.anzeigencheck_link_device(uuid, text) from public, anon, authenticated;
revoke all on function public.anzeigencheck_device_plan(text) from public, anon, authenticated;
revoke all on function public.anzeigencheck_sync_subscription(uuid, text, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.anzeigencheck_my_account() from public, anon;
revoke all on function public.anzeigencheck_my_devices() from public, anon;
revoke all on function public.anzeigencheck_unlink_device(uuid) from public, anon;

grant execute on function public.anzeigencheck_link_device(uuid, text) to service_role;
grant execute on function public.anzeigencheck_device_plan(text) to service_role;
grant execute on function public.anzeigencheck_sync_subscription(uuid, text, text, text, timestamptz) to service_role;
grant execute on function public.anzeigencheck_my_account() to authenticated;
grant execute on function public.anzeigencheck_my_devices() to authenticated;
grant execute on function public.anzeigencheck_unlink_device(uuid) to authenticated;
