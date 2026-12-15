-- Invariants F1–F6 of 0005_fake_shops (run against the schema after 0006:
-- one row per domain and source). One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);
grant all on results to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'bob@example.test');
insert into anzeigencheck.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');

-- F1: privileges and non-admin
insert into results values
  ('F1 no table read', not has_table_privilege('authenticated', 'anzeigencheck.fake_shops', 'select')
    and not has_table_privilege('anon', 'anzeigencheck.fake_shops', 'select')),
  ('F1 anon: no shop functions',
    not has_function_privilege('anon', 'public.anzeigencheck_admin_shop_add(text[], text, text, date)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_shop_remove(text)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_shops(text, integer)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_fake_shop_list()', 'execute'));

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true) \gset
do $$
declare
  calls text[] := array[
    'select public.anzeigencheck_admin_shop_add(array[''x-shop.de''], ''Test'', null, null)',
    'select public.anzeigencheck_admin_shop_remove(''x-shop.de'')',
    'select * from public.anzeigencheck_admin_shops(null, 10)'
  ];
  c text;
begin
  foreach c in array calls loop
    begin
      execute c;
      insert into results values ('F1 non-admin refused: ' || c, false);
    exception when insufficient_privilege then
      insert into results values ('F1 non-admin refused: ' || c, true);
    end;
  end loop;
end;
$$;
reset role;

-- F2–F4, F6 as admin
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
insert into results select 'F2 add returns count',
  public.anzeigencheck_admin_shop_add(array['billig-shop.de', 'xn--mbel-5qa.de', 'billig-shop.de'], 'Watchlist Internet',
    'https://www.watchlist-internet.at/', '2026-12-01') = 2;
insert into results select 'F2 add again updates', public.anzeigencheck_admin_shop_add(array['billig-shop.de'], 'Watchlist Internet', null, null) = 1;
insert into results
  select 'F2 list shows one row per domain and source', count(*) = 2 and min(total) = 2
    and bool_or(domain = 'billig-shop.de' and source = 'Watchlist Internet' and source_url is null and listed_on is null)
  from public.anzeigencheck_admin_shops(null, 50);
insert into results
  select 'F2 search by domain', count(*) = 1 and min(domain) = 'xn--mbel-5qa.de'
  from public.anzeigencheck_admin_shops('mbel', 50);
insert into results
  select 'F2 search by source', count(*) = 2 from public.anzeigencheck_admin_shops('watchlist', 50);
insert into results
  select 'F2 search treats _ literally', count(*) = 0 from public.anzeigencheck_admin_shops('billig_shop', 50);

do $$
declare
  bad text[] := array['https://evil.de', 'evil.de/path', 'www.evil.de', 'EVIL.de', 'localhost', 'evil..de', '-evil.de', repeat('a', 64) || '.de'];
  d text;
begin
  foreach d in array bad loop
    begin
      perform public.anzeigencheck_admin_shop_add(array[d], 'Test', null, null);
      insert into results values ('F3 invalid domain rejected: ' || d, false);
    exception when check_violation then
      insert into results values ('F3 invalid domain rejected: ' || d, true);
    end;
  end loop;
  foreach d in array array['', '   ', repeat('s', 101)] loop
    begin
      perform public.anzeigencheck_admin_shop_add(array['ok-shop.de'], d, null, null);
      insert into results values ('F3 bad source rejected', false);
    exception when invalid_parameter_value then
      insert into results values ('F3 bad source rejected', true);
    end;
  end loop;
  begin
    perform public.anzeigencheck_admin_shop_add(array['ok-shop.de'], 'Test', 'http://not-https.de', null);
    insert into results values ('F3 non-https source url rejected', false);
  exception when check_violation then
    insert into results values ('F3 non-https source url rejected', true);
  end;
end;
$$;

insert into results select 'F6 remove known', public.anzeigencheck_admin_shop_remove('xn--mbel-5qa.de');
insert into results select 'F6 remove unknown is false', not public.anzeigencheck_admin_shop_remove('nie-gelistet.de');
reset role;

insert into results
  select 'F4 log', count(*) filter (where action = 'shop_add') = 2 and count(*) filter (where action = 'shop_remove') = 1
    and bool_and(admin_id = '00000000-0000-0000-0000-0000000000a1')
  from anzeigencheck.admin_log;

-- F5: list only for service_role
insert into results values ('F5 list only service_role',
  not has_function_privilege('authenticated', 'public.anzeigencheck_fake_shop_list()', 'execute')
  and has_function_privilege('service_role', 'public.anzeigencheck_fake_shop_list()', 'execute'));
set local role service_role;
insert into results
  select 'F5 list content', count(*) = 1 and min(domain) = 'billig-shop.de' and min(source) = 'Watchlist Internet'
  from public.anzeigencheck_fake_shop_list();
reset role;

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
