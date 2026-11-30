-- Invariants G1–G10 of 0003_admin. One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);
grant all on results to authenticated;

insert into auth.users (id, email, created_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.test', now() - interval '30 days'),
  ('00000000-0000-0000-0000-0000000000b1', 'bob@example.test', now() - interval '20 days'),
  ('00000000-0000-0000-0000-0000000000c1', 'carla_paid@example.test', now() - interval '1 day');
insert into anzeigencheck.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');

-- bob has one device, carla a paid subscription
select public.anzeigencheck_link_device('00000000-0000-0000-0000-0000000000b1', repeat('b', 64));
select public.anzeigencheck_link_device('00000000-0000-0000-0000-0000000000c1', repeat('c', 64));
select public.anzeigencheck_sync_subscription('00000000-0000-0000-0000-0000000000c1', 'cus_c', 'sub_c', 'active', now() + interval '30 days');

-- G8: daily numbers
do $$
declare
  h1 text := repeat('1', 64);
  h2 text := repeat('2', 64);
  r record;
begin
  perform public.anzeigencheck_consume_check(h1, 2, 'check');
  perform public.anzeigencheck_consume_check(h1, 2, 'check');
  select * into r from public.anzeigencheck_consume_check(h1, 2, 'check');
  insert into results values ('G8 limit still enforced', not r.allowed and r.used = 2);
  perform public.anzeigencheck_consume_check(h2, 2);
  perform public.anzeigencheck_consume_check(repeat('3', 64), 5, 'ai');
  insert into results values ('G8 check counted',
    (select allowed = 3 and refused = 1 and devices = 2 from anzeigencheck.daily_stats where day = current_date and kind = 'check'));
  insert into results values ('G8 ai counted separately',
    (select allowed = 1 and refused = 0 and devices = 1 from anzeigencheck.daily_stats where day = current_date and kind = 'ai'));
  begin
    perform public.anzeigencheck_consume_check(h1, 2, 'other');
    insert into results values ('G8 unknown kind rejected', false);
  exception when invalid_parameter_value then
    insert into results values ('G8 unknown kind rejected', true);
  end;
end;
$$;

-- G1: a non-admin (bob) is refused everywhere
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true) \gset
insert into results select 'G1 non-admin am_i_admin false', not public.anzeigencheck_am_i_admin();
do $$
declare
  calls text[] := array[
    'select * from public.anzeigencheck_admin_overview()',
    'select * from public.anzeigencheck_admin_daily(30)',
    'select * from public.anzeigencheck_admin_users(null, ''all'', 50, 0)',
    'select public.anzeigencheck_admin_gift_pro(''00000000-0000-0000-0000-0000000000b1'', null, null)',
    'select public.anzeigencheck_admin_revoke_pro(''00000000-0000-0000-0000-0000000000c1'')',
    'select * from public.anzeigencheck_admin_log(10)'
  ];
  c text;
begin
  foreach c in array calls loop
    begin
      execute c;
      insert into results values ('G1 non-admin refused: ' || c, false);
    exception when insufficient_privilege then
      insert into results values ('G1 non-admin refused: ' || c, true);
    end;
  end loop;
end;
$$;
select set_config('request.jwt.claim.sub', '', true) \gset
insert into results select 'G1 no session am_i_admin false', not public.anzeigencheck_am_i_admin();
reset role;

-- G2–G7 as admin
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
insert into results select 'G2 admin am_i_admin', public.anzeigencheck_am_i_admin();
insert into results
  select 'G2 overview', users_total = 3 and pro_paid = 1 and pro_gift = 0 and devices_linked = 2
    and checks_today = 3 and ai_today = 1 and refused_today = 1 and active_devices_today = 2
  from public.anzeigencheck_admin_overview();
insert into results
  select 'G2 user list newest first', array_agg(email order by ord) = array['carla_paid@example.test', 'bob@example.test', 'admin@example.test']
    and min(total) = 3
  from (select email, total, row_number() over () as ord from public.anzeigencheck_admin_users(null, 'all', 50, 0)) x;
insert into results
  select 'G2 search by e-mail', count(*) = 1 and min(email) = 'bob@example.test'
  from public.anzeigencheck_admin_users('BOB', 'all', 50, 0);
insert into results
  select 'G2 search treats _ literally', count(*) = 1 and min(email) = 'carla_paid@example.test'
  from public.anzeigencheck_admin_users('a_p', 'all', 50, 0);
insert into results
  select 'G2 filter paid', count(*) = 1 and min(email) = 'carla_paid@example.test' and min(pro_source) = 'stripe'
  from public.anzeigencheck_admin_users(null, 'paid', 50, 0);
insert into results
  select 'G2 daily', count(*) = 2 from public.anzeigencheck_admin_daily(7);

-- G3: gift without end date
insert into results select 'G3 gift returns true',
  public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000b1', null, 'Tester');
insert into results
  select 'G3 gift shows in list', plan = 'pro' and pro_source = 'gift' and gift_until is null and gift_note = 'Tester'
  from public.anzeigencheck_admin_users('bob', 'gift', 50, 0);
insert into results
  select 'G3 overview counts gift', pro_gift = 1 and pro_paid = 1 from public.anzeigencheck_admin_overview();
reset role;
insert into results select 'G3 gifted device is pro', public.anzeigencheck_device_plan(repeat('b', 64)) = 'pro';

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true) \gset
insert into results
  select 'G3 my_account shows gift', plan = 'pro' and pro_source = 'gift' and gift_until is null
  from public.anzeigencheck_my_account();
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset

-- G4: end dates
do $$
begin
  begin
    perform public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000b1', now() - interval '1 day', null);
    insert into results values ('G4 past end date refused', false);
  exception when invalid_parameter_value then
    insert into results values ('G4 past end date refused', true);
  end;
  perform public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000b1', now() + interval '10 days', null);
  insert into results values ('G4 end date replaced',
    (select gift_until is not null from public.anzeigencheck_admin_users('bob', 'all', 1, 0)));

  -- G6: unknown user
  begin
    perform public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000ff', null, null);
    insert into results values ('G6 unknown user refused', false);
  exception when invalid_parameter_value then
    insert into results values ('G6 unknown user refused', true);
  end;
end;
$$;
reset role;
update anzeigencheck.accounts set gift_until = now() - interval '1 minute'
  where user_id = '00000000-0000-0000-0000-0000000000b1';
insert into results select 'G4 expired gift is free', public.anzeigencheck_device_plan(repeat('b', 64)) = 'free';

-- G5: revoke
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
insert into results select 'G5 revoke of expired gift returns false',
  not public.anzeigencheck_admin_revoke_pro('00000000-0000-0000-0000-0000000000b1');
select public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000b1', null, null);
insert into results select 'G5 revoke returns true',
  public.anzeigencheck_admin_revoke_pro('00000000-0000-0000-0000-0000000000b1');
select public.anzeigencheck_admin_gift_pro('00000000-0000-0000-0000-0000000000c1', null, 'extra');
select public.anzeigencheck_admin_revoke_pro('00000000-0000-0000-0000-0000000000c1');
insert into results
  select 'G7 log written', count(*) = 6 and bool_and(admin_email = 'admin@example.test')
  from public.anzeigencheck_admin_log(50);
reset role;
insert into results select 'G5 revoked is free', public.anzeigencheck_device_plan(repeat('b', 64)) = 'free';
insert into results select 'G5 paid stays pro after revoke', public.anzeigencheck_device_plan(repeat('c', 64)) = 'pro'
  and (select stripe_subscription_id = 'sub_c' and subscription_status = 'active'
       from anzeigencheck.accounts where user_id = '00000000-0000-0000-0000-0000000000c1');
insert into results select 'G7 log has admin id',
  (select bool_and(admin_id = '00000000-0000-0000-0000-0000000000a1') from anzeigencheck.admin_log);

-- G9: privileges
insert into results values
  ('G9 no table read', not has_table_privilege('authenticated', 'anzeigencheck.admins', 'select')
    and not has_table_privilege('authenticated', 'anzeigencheck.daily_stats', 'select')
    and not has_table_privilege('authenticated', 'anzeigencheck.admin_log', 'select')
    and not has_table_privilege('anon', 'anzeigencheck.admins', 'select')),
  ('G9 anon: no admin functions',
    not has_function_privilege('anon', 'public.anzeigencheck_am_i_admin()', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_overview()', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_daily(integer)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_users(text, text, integer, integer)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_gift_pro(uuid, timestamptz, text)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_revoke_pro(uuid)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_log(integer)', 'execute')),
  ('G9 consume_check only service_role',
    not has_function_privilege('authenticated', 'public.anzeigencheck_consume_check(text, integer, text)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_consume_check(text, integer, text)', 'execute')
    and has_function_privilege('service_role', 'public.anzeigencheck_consume_check(text, integer, text)', 'execute')),
  ('G9 my_account still granted', has_function_privilege('authenticated', 'public.anzeigencheck_my_account()', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_my_account()', 'execute'));

-- G10: cascade
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
insert into results values ('G10 admin row removed with user', not exists (select 1 from anzeigencheck.admins));

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
