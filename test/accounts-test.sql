-- Invariants A1–A8 of 0002_accounts. One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);
grant all on results to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');

do $$
declare
  ua uuid := '00000000-0000-0000-0000-00000000000a';
  ub uuid := '00000000-0000-0000-0000-00000000000b';
  d1 text := repeat('1', 64);
  d2 text := repeat('2', 64);
  n integer;
  i integer;
begin
  -- A1/A2: free without subscription, unknown device free
  n := public.anzeigencheck_link_device(ua, d1);
  insert into results values ('A1 link returns count', n = 1);
  insert into results values ('A1 linked without subscription is free', public.anzeigencheck_device_plan(d1) = 'free');
  insert into results values ('A2 unknown device is free', public.anzeigencheck_device_plan(repeat('9', 64)) = 'free');

  -- A1: active / trialing / past_due are pro, canceled is free
  perform public.anzeigencheck_sync_subscription(ua, 'cus_a', 'sub_a', 'active', now() + interval '30 days');
  insert into results values ('A1 active is pro', public.anzeigencheck_device_plan(d1) = 'pro');
  perform public.anzeigencheck_sync_subscription(ua, 'cus_a', 'sub_a', 'trialing', null);
  insert into results values ('A1 trialing is pro', public.anzeigencheck_device_plan(d1) = 'pro');
  perform public.anzeigencheck_sync_subscription(ua, 'cus_a', 'sub_a', 'past_due', null);
  insert into results values ('A1 past_due is pro', public.anzeigencheck_device_plan(d1) = 'pro');
  perform public.anzeigencheck_sync_subscription(ua, 'cus_a', 'sub_a', 'canceled', null);
  insert into results values ('A1 canceled is free', public.anzeigencheck_device_plan(d1) = 'free');

  -- A6: by customer id, unknown user ignored
  insert into results values ('A6 by customer id returns true',
    public.anzeigencheck_sync_subscription(null, 'cus_a', 'sub_a', 'active', null));
  insert into results values ('A6 by customer id makes pro', public.anzeigencheck_device_plan(d1) = 'pro');
  insert into results values ('A6 unknown customer ignored',
    not public.anzeigencheck_sync_subscription(null, 'cus_unknown', 'sub_x', 'active', null));
  insert into results values ('A6 unknown user ignored',
    not public.anzeigencheck_sync_subscription('00000000-0000-0000-0000-0000000000ff', 'cus_z', 'sub_z', 'active', null));

  -- A3: relinking moves the device; limit of 5
  n := public.anzeigencheck_link_device(ub, d1);
  insert into results values ('A3 relink moves device',
    n = 1 and (select user_id from anzeigencheck.device_links where device_hash = d1) = ub
    and public.anzeigencheck_device_plan(d1) = 'free');
  n := public.anzeigencheck_link_device(ub, d1);
  insert into results values ('A3 relink same account is a no-op', n = 1);
  for i in 2..5 loop
    perform public.anzeigencheck_link_device(ub, repeat(i::text, 64));
  end loop;
  begin
    perform public.anzeigencheck_link_device(ub, repeat('6', 64));
    insert into results values ('A3 sixth device refused', false);
  exception when raise_exception then
    insert into results values ('A3 sixth device refused', sqlerrm = 'device_limit');
  end;

  -- today's usage for A4
  insert into anzeigencheck.check_usage values (d1, current_date, 2), (d2, current_date, 1), (d2, current_date - 1, 3);
  -- user a's only device now is a fresh one with one check today
  perform public.anzeigencheck_link_device(ua, repeat('7', 64));
  insert into anzeigencheck.check_usage values (repeat('7', 64), current_date, 1);
end;
$$;

-- A4/A5 as user a (authenticated)
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true) \gset
insert into results
  select 'A4 own account', plan = 'pro' and devices = 1 and checks_today = 1 and stripe_customer_id = 'cus_a'
  from public.anzeigencheck_my_account();
insert into results
  select 'A4 own devices only', count(*) = 1 and sum(checks_today) = 1 from public.anzeigencheck_my_devices();
reset role;

-- A5 precise: user a tries b's device id
do $$
declare v_id uuid;
begin
  select id into v_id from anzeigencheck.device_links where device_hash = repeat('1', 64);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
  insert into results values ('A5 foreign unlink refused', not public.anzeigencheck_unlink_device(v_id)
    and exists (select 1 from anzeigencheck.device_links where id = v_id));
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
  insert into results values ('A5 own unlink returns true', public.anzeigencheck_unlink_device(v_id));
  insert into results values ('A5 own unlink removes', not exists (select 1 from anzeigencheck.device_links where id = v_id));
  perform set_config('request.jwt.claim.sub', '', true);
  begin
    perform * from public.anzeigencheck_my_account();
    insert into results values ('A4 no session raises', false);
  exception when insufficient_privilege then
    insert into results values ('A4 no session raises', true);
  end;
end;
$$;

-- A8: deleting the auth user cascades
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
insert into results values ('A8 cascade on user delete',
  not exists (select 1 from anzeigencheck.device_links where user_id = '00000000-0000-0000-0000-00000000000b')
  and not exists (select 1 from anzeigencheck.accounts where user_id = '00000000-0000-0000-0000-00000000000b'));

-- A7: privileges
insert into results values
  ('A7 anon: no link', not has_function_privilege('anon', 'public.anzeigencheck_link_device(uuid, text)', 'execute')),
  ('A7 authenticated: no link', not has_function_privilege('authenticated', 'public.anzeigencheck_link_device(uuid, text)', 'execute')),
  ('A7 authenticated: no plan', not has_function_privilege('authenticated', 'public.anzeigencheck_device_plan(text)', 'execute')),
  ('A7 authenticated: no sync', not has_function_privilege('authenticated', 'public.anzeigencheck_sync_subscription(uuid, text, text, text, timestamptz)', 'execute')),
  ('A7 anon: no my_account', not has_function_privilege('anon', 'public.anzeigencheck_my_account()', 'execute')),
  ('A7 anon: no my_devices', not has_function_privilege('anon', 'public.anzeigencheck_my_devices()', 'execute')),
  ('A7 anon: no unlink', not has_function_privilege('anon', 'public.anzeigencheck_unlink_device(uuid)', 'execute')),
  ('A7 authenticated: my_account', has_function_privilege('authenticated', 'public.anzeigencheck_my_account()', 'execute')),
  ('A7 service_role: link', has_function_privilege('service_role', 'public.anzeigencheck_link_device(uuid, text)', 'execute')),
  ('A7 service_role: plan', has_function_privilege('service_role', 'public.anzeigencheck_device_plan(text)', 'execute')),
  ('A7 service_role: sync', has_function_privilege('service_role', 'public.anzeigencheck_sync_subscription(uuid, text, text, text, timestamptz)', 'execute')),
  ('A7 authenticated: no table read', not has_table_privilege('authenticated', 'anzeigencheck.accounts', 'select')
    and not has_table_privilege('authenticated', 'anzeigencheck.device_links', 'select'));

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
