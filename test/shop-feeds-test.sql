-- Invariants S1–S8 of 0006_shop_feeds. One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);
grant all on results to authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'bob@example.test');
insert into anzeigencheck.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');

-- S6: privileges
insert into results values
  ('S6 import only service_role',
    has_function_privilege('service_role', 'public.anzeigencheck_import_feed(text, text, text, text, text[])', 'execute')
    and not has_function_privilege('authenticated', 'public.anzeigencheck_import_feed(text, text, text, text, text[])', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_import_feed(text, text, text, text, text[])', 'execute')),
  ('S6 anon: no new admin functions',
    not has_function_privilege('anon', 'public.anzeigencheck_admin_shop_unexclude(text)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_shop_exclusions(integer)', 'execute')
    and not has_function_privilege('anon', 'public.anzeigencheck_admin_shops(text, integer)', 'execute')),
  ('S6 no table read', not has_table_privilege('authenticated', 'anzeigencheck.shop_exclusions', 'select')
    and not has_table_privilege('anon', 'anzeigencheck.shop_exclusions', 'select'));

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true) \gset
do $$
declare
  calls text[] := array[
    'select public.anzeigencheck_admin_shop_unexclude(''x-shop.de'')',
    'select * from public.anzeigencheck_admin_shop_exclusions(10)'
  ];
  c text;
begin
  foreach c in array calls loop
    begin
      execute c;
      insert into results values ('S6 non-admin refused: ' || c, false);
    exception when insufficient_privilege then
      insert into results values ('S6 non-admin refused: ' || c, true);
    end;
  end loop;
end;
$$;
reset role;

-- S1: manual entry plus feed entry for the same domain
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
select public.anzeigencheck_admin_shop_add(array['doppelt.cz', 'manuell.de'], 'Watchlist Internet', null, null);
reset role;

set local role service_role;
insert into results
  select 'S2 first import', added = 3 and removed = 0 and total = 3
  from public.anzeigencheck_import_feed('coi', 'Česká obchodní inspekce (ČOI)', 'https://coi.gov.cz/', 'risky',
    array['doppelt.cz', 'eins.cz', 'zwei.com', 'eins.cz']);
insert into results
  select 'S1 two sources for one domain', count(*) = 2 from public.anzeigencheck_fake_shop_list() where domain = 'doppelt.cz';
insert into results
  select 'S8 list has kind and feed', bool_and(kind = 'risky' and feed = 'coi') from public.anzeigencheck_fake_shop_list() where source like 'Česká%';
insert into results
  select 'S2 second import adds and withdraws', added = 1 and removed = 1 and total = 3
  from public.anzeigencheck_import_feed('coi', 'Česká obchodní inspekce (ČOI)', 'https://coi.gov.cz/', 'risky',
    array['doppelt.cz', 'eins.cz', 'drei.shop']);
insert into results
  select 'S2 withdrawn gone, others stay',
    not exists (select 1 from public.anzeigencheck_fake_shop_list() where domain = 'zwei.com')
    and exists (select 1 from public.anzeigencheck_fake_shop_list() where domain = 'manuell.de' and feed is null)
    and exists (select 1 from public.anzeigencheck_fake_shop_list() where domain = 'doppelt.cz' and feed is null);

-- S3: shrink guard and empty feed
do $$
declare
  big text[] := array(select 'shop' || i || '.cz' from generate_series(1, 30) i);
begin
  perform public.anzeigencheck_import_feed('test_feed', 'Test', null, 'fake', big);
  begin
    perform public.anzeigencheck_import_feed('test_feed', 'Test', null, 'fake', big[1:10]);
    insert into results values ('S3 shrink refused', false);
  exception when invalid_parameter_value then
    insert into results values ('S3 shrink refused', (select count(*) = 30 from public.anzeigencheck_fake_shop_list() where feed = 'test_feed'));
  end;
  perform public.anzeigencheck_import_feed('test_feed', 'Test', null, 'fake', big[1:20]);
  insert into results values ('S3 moderate shrink allowed', (select count(*) = 20 from public.anzeigencheck_fake_shop_list() where feed = 'test_feed'));
  begin
    perform public.anzeigencheck_import_feed('test_feed', 'Test', null, 'fake', '{}');
    insert into results values ('S3 empty refused', false);
  exception when invalid_parameter_value then
    insert into results values ('S3 empty refused', true);
  end;
end;
$$;
reset role;

-- S5: admin remove excludes, import skips, unexclude lifts
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
insert into results select 'S5 remove', public.anzeigencheck_admin_shop_remove('doppelt.cz');
insert into results select 'S5 excluded listed', count(*) = 1 from public.anzeigencheck_admin_shop_exclusions(10) where domain = 'doppelt.cz';
insert into results select 'S4 admin add skips excluded',
  public.anzeigencheck_admin_shop_add(array['doppelt.cz'], 'Watchlist Internet', null, null) = 0;
reset role;

set local role service_role;
select * from public.anzeigencheck_import_feed('coi', 'Česká obchodní inspekce (ČOI)', 'https://coi.gov.cz/', 'risky',
  array['doppelt.cz', 'eins.cz', 'drei.shop']) \gset
insert into results select 'S4 import skips excluded', not exists (select 1 from public.anzeigencheck_fake_shop_list() where domain = 'doppelt.cz');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true) \gset
insert into results select 'S5 unexclude', public.anzeigencheck_admin_shop_unexclude('doppelt.cz');
insert into results select 'S5 unexclude unknown false', not public.anzeigencheck_admin_shop_unexclude('doppelt.cz');
reset role;

set local role service_role;
select * from public.anzeigencheck_import_feed('coi', 'Česká obchodní inspekce (ČOI)', 'https://coi.gov.cz/', 'risky',
  array['doppelt.cz', 'eins.cz', 'drei.shop']) \gset
insert into results select 'S5 back after unexclude', exists (select 1 from public.anzeigencheck_fake_shop_list() where domain = 'doppelt.cz');
reset role;

-- S7 / S5 logging
insert into results
  select 'S7 imports logged', count(*) = 6 and bool_and(admin_id is null and detail ? 'added' and detail ? 'removed')
  from anzeigencheck.admin_log where action = 'feed_import';
insert into results
  select 'S5 remove and unexclude logged',
    count(*) filter (where action = 'shop_remove') = 1 and count(*) filter (where action = 'shop_unexclude') = 1
  from anzeigencheck.admin_log;

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
