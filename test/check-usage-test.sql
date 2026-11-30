-- Invariants I1–I6 of 0001_check_usage. One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);

do $$
declare
  h1 text := repeat('a', 64);
  h2 text := repeat('b', 64);
  r record;
  i integer;
begin
  -- I1: three allowed, fourth refused
  for i in 1..3 loop
    select * into r from public.anzeigencheck_consume_check(h1, 3);
    insert into results values ('I1 allowed #' || i, r.allowed and r.used = i and r.remaining = 3 - i);
  end loop;
  select * into r from public.anzeigencheck_consume_check(h1, 3);
  insert into results values ('I1 refused beyond limit', not r.allowed and r.remaining = 0);

  -- I2: refused calls do not raise the counter
  perform public.anzeigencheck_consume_check(h1, 3);
  insert into results values ('I2 counter stays at limit',
    (select count from anzeigencheck.check_usage where device_hash = h1 and day = current_date) = 3);

  -- I3: other device and other day are independent
  select * into r from public.anzeigencheck_consume_check(h2, 3);
  insert into results values ('I3 other device starts fresh', r.allowed and r.used = 1);
  insert into anzeigencheck.check_usage values (h2, current_date - 1, 3);
  select * into r from public.anzeigencheck_consume_check(h2, 3);
  insert into results values ('I3 yesterday does not count today', r.allowed and r.used = 2);

  -- I4: old rows are removed
  insert into anzeigencheck.check_usage values (h2, current_date - 5, 1);
  perform public.anzeigencheck_consume_check(h2, 3);
  insert into results values ('I4 old rows deleted',
    not exists (select 1 from anzeigencheck.check_usage where day < current_date - 1));

  -- limit 0 refuses without leaving a positive counter
  select * into r from public.anzeigencheck_consume_check(repeat('c', 64), 0);
  insert into results values ('I1 limit 0 refuses', not r.allowed and r.used = 0);

  -- I6: invalid input
  begin
    perform public.anzeigencheck_consume_check('short', 3);
    insert into results values ('I6 short hash rejected', false);
  exception when invalid_parameter_value then
    insert into results values ('I6 short hash rejected', true);
  end;
  begin
    perform public.anzeigencheck_consume_check(h1, -1);
    insert into results values ('I6 negative limit rejected', false);
  exception when invalid_parameter_value then
    insert into results values ('I6 negative limit rejected', true);
  end;
end;
$$;

-- I5: privileges
insert into results values
  ('I5 anon cannot execute', not has_function_privilege('anon', 'public.anzeigencheck_consume_check(text, integer)', 'execute')),
  ('I5 authenticated cannot execute', not has_function_privilege('authenticated', 'public.anzeigencheck_consume_check(text, integer)', 'execute')),
  ('I5 service_role can execute', has_function_privilege('service_role', 'public.anzeigencheck_consume_check(text, integer)', 'execute')),
  ('I5 anon cannot select', not has_table_privilege('anon', 'anzeigencheck.check_usage', 'select')),
  ('I5 authenticated cannot select', not has_table_privilege('authenticated', 'anzeigencheck.check_usage', 'select'));

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
