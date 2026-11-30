-- 0004_quota_credits: monthly Pro quota per account and single AI analyses.
--
-- Pro (4,99 €/month from 30.11.2026) no longer means "unlimited": every
-- account gets a fixed number of checks and AI analyses per calendar month
-- (Europe/Berlin), shared by all its devices, so sharing one account does not
-- pay off. The numbers live in the app (env), the counters here. The daily
-- per-device limits of 0001/0003 stay as a brake.
--
-- Single AI analysis (1,99 € one-off via Stripe Checkout): the webhook adds
-- credits to the account; an analysis uses the monthly Pro quota first and a
-- credit only when there is no quota left (or no Pro). A failed analysis
-- gives back what it used. Stored per purchase: only the Checkout session id
-- (idempotency), the user and the number of credits.
--
-- Invariants (test/quota-test.sql):
--   Q1  consume_month counts per account, month and kind; devices of the same
--       account share the counter; the limit+1st call is refused and does not
--       count; another account has its own counter.
--   Q2  consume_month for a device without Pro is refused with source 'none'.
--   Q3  consume_ai uses the Pro quota first, then credits; without Pro it uses
--       credits only; with neither it is refused; credits never go below 0.
--   Q4  refund_ai gives back exactly one unit of the source it names, never
--       below 0 used.
--   Q5  grant_credits is idempotent per Checkout session; an unknown user or
--       a non-positive count is refused (false).
--   Q6  my_usage shows only the caller's month counters and credits; without
--       a session it raises.
--   Q7  anon and authenticated can call none of consume/refund/grant; only
--       service_role. my_usage only authenticated. No table is readable by
--       anon or authenticated.
--   Q8  deleting the auth user removes counters and purchases.

alter table anzeigencheck.accounts
  add column ai_credits integer not null default 0 check (ai_credits >= 0);

create table anzeigencheck.monthly_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  kind text not null check (kind in ('check', 'ai')),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, month, kind)
);

create table anzeigencheck.credit_purchases (
  session_id text primary key check (session_id like 'cs_%'),
  user_id uuid not null references auth.users (id) on delete cascade,
  credits integer not null check (credits > 0),
  created_at timestamptz not null default now()
);

alter table anzeigencheck.monthly_usage enable row level security;
alter table anzeigencheck.credit_purchases enable row level security;
revoke all on anzeigencheck.monthly_usage, anzeigencheck.credit_purchases from public, anon, authenticated;

-- First day of the current month in Germany.
create function anzeigencheck.current_month()
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('month', now() at time zone 'Europe/Berlin')::date
$$;
revoke all on function anzeigencheck.current_month() from public, anon, authenticated;

-- Account behind a device and whether it is Pro right now.
create function anzeigencheck.device_account(p_device_hash text, out user_id uuid, out pro boolean)
language sql
stable
set search_path = ''
as $$
  select d.user_id, coalesce(anzeigencheck.has_pro(a.subscription_status, a.gift_since, a.gift_until), false)
  from anzeigencheck.device_links d
  left join anzeigencheck.accounts a on a.user_id = d.user_id
  where d.device_hash = p_device_hash
$$;
revoke all on function anzeigencheck.device_account(text) from public, anon, authenticated;

-- One more unit of the month counter if below the limit; returns the new count or null.
create function anzeigencheck.take_month(p_user uuid, p_kind text, p_limit integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into anzeigencheck.monthly_usage as m (user_id, month, kind, used)
  values (p_user, anzeigencheck.current_month(), p_kind, 1)
  on conflict (user_id, month, kind) do update
    set used = m.used + 1
    where m.used < p_limit
  returning m.used into v_count;
  if v_count is not null and v_count > p_limit then
    update anzeigencheck.monthly_usage set used = used - 1
      where user_id = p_user and month = anzeigencheck.current_month() and kind = p_kind;
    return null;
  end if;
  return v_count;
end;
$$;
revoke all on function anzeigencheck.take_month(uuid, text, integer) from public, anon, authenticated;

-- service_role: monthly Pro quota for checks (or ai) of the device's account.
create function public.anzeigencheck_consume_month(p_device_hash text, p_kind text, p_limit integer)
returns table (allowed boolean, source text, used integer, remaining integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_pro boolean;
  v_count integer;
begin
  if p_device_hash is null or length(p_device_hash) < 32 then
    raise exception 'invalid device hash' using errcode = '22023';
  end if;
  if p_kind is null or p_kind not in ('check', 'ai') then
    raise exception 'invalid kind' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 0 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;

  select da.user_id, da.pro into v_user, v_pro from anzeigencheck.device_account(p_device_hash) da;
  if v_user is null or not v_pro then
    return query select false, 'none'::text, 0, 0;
    return;
  end if;

  v_count := anzeigencheck.take_month(v_user, p_kind, p_limit);
  if v_count is null then
    return query select false, 'pro'::text, p_limit, 0;
    return;
  end if;
  return query select true, 'pro'::text, v_count, greatest(p_limit - v_count, 0);
end;
$$;

-- service_role: one AI analysis. Pro quota first, then a bought credit.
-- remaining = what is left of the source that was used.
create function public.anzeigencheck_consume_ai(p_device_hash text, p_month_limit integer)
returns table (allowed boolean, source text, remaining integer, credits integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_pro boolean;
  v_count integer;
  v_credits integer;
begin
  if p_device_hash is null or length(p_device_hash) < 32 then
    raise exception 'invalid device hash' using errcode = '22023';
  end if;
  if p_month_limit is null or p_month_limit < 0 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;

  select da.user_id, da.pro into v_user, v_pro from anzeigencheck.device_account(p_device_hash) da;
  if v_user is null then
    return query select false, 'none'::text, 0, 0;
    return;
  end if;

  if v_pro then
    v_count := anzeigencheck.take_month(v_user, 'ai', p_month_limit);
    if v_count is not null then
      select a.ai_credits into v_credits from anzeigencheck.accounts a where a.user_id = v_user;
      return query select true, 'pro'::text, greatest(p_month_limit - v_count, 0), coalesce(v_credits, 0);
      return;
    end if;
  end if;

  update anzeigencheck.accounts set ai_credits = ai_credits - 1
    where user_id = v_user and ai_credits > 0
  returning ai_credits into v_credits;
  if v_credits is not null then
    return query select true, 'credit'::text, v_credits, v_credits;
    return;
  end if;

  return query select false, case when v_pro then 'pro' else 'none' end, 0, 0;
end;
$$;

-- service_role: give back one unit after a failed analysis.
create function public.anzeigencheck_refund_ai(p_device_hash text, p_source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  select da.user_id into v_user from anzeigencheck.device_account(p_device_hash) da;
  if v_user is null then
    return false;
  end if;
  if p_source = 'credit' then
    update anzeigencheck.accounts set ai_credits = ai_credits + 1 where user_id = v_user;
    return found;
  elsif p_source = 'pro' then
    update anzeigencheck.monthly_usage set used = used - 1
      where user_id = v_user and month = anzeigencheck.current_month() and kind = 'ai' and used > 0;
    return found;
  end if;
  return false;
end;
$$;

-- service_role: Stripe webhook adds bought analyses, once per Checkout session.
create function public.anzeigencheck_grant_credits(p_user_id uuid, p_session_id text, p_credits integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or p_credits is null or p_credits <= 0 or p_session_id is null or p_session_id not like 'cs_%'
     or not exists (select 1 from auth.users where id = p_user_id) then
    return false;
  end if;
  insert into anzeigencheck.credit_purchases (session_id, user_id, credits)
  values (p_session_id, p_user_id, p_credits)
  on conflict (session_id) do nothing;
  if not found then
    return false;
  end if;
  insert into anzeigencheck.accounts as a (user_id, ai_credits) values (p_user_id, p_credits)
  on conflict (user_id) do update set ai_credits = a.ai_credits + excluded.ai_credits, updated_at = now();
  return true;
end;
$$;

-- authenticated: this month's counters and the credits of the own account.
create function public.anzeigencheck_my_usage()
returns table (month date, checks_used integer, ai_used integer, ai_credits integer)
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
    anzeigencheck.current_month(),
    coalesce((select m.used from anzeigencheck.monthly_usage m
               where m.user_id = v_user and m.month = anzeigencheck.current_month() and m.kind = 'check'), 0),
    coalesce((select m.used from anzeigencheck.monthly_usage m
               where m.user_id = v_user and m.month = anzeigencheck.current_month() and m.kind = 'ai'), 0),
    coalesce((select a.ai_credits from anzeigencheck.accounts a where a.user_id = v_user), 0);
end;
$$;

revoke all on function public.anzeigencheck_consume_month(text, text, integer) from public, anon, authenticated;
revoke all on function public.anzeigencheck_consume_ai(text, integer) from public, anon, authenticated;
revoke all on function public.anzeigencheck_refund_ai(text, text) from public, anon, authenticated;
revoke all on function public.anzeigencheck_grant_credits(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.anzeigencheck_consume_month(text, text, integer) to service_role;
grant execute on function public.anzeigencheck_consume_ai(text, integer) to service_role;
grant execute on function public.anzeigencheck_refund_ai(text, text) to service_role;
grant execute on function public.anzeigencheck_grant_credits(uuid, text, integer) to service_role;
revoke all on function public.anzeigencheck_my_usage() from public, anon;
grant execute on function public.anzeigencheck_my_usage() to authenticated;
