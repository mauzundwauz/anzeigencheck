-- Invariants Q1–Q8 of 0004_quota_credits. One transaction, rolled back.
-- Last line must read: ALL OK | t
begin;

create temp table results (name text, ok boolean);
grant all on results to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'pro@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'free@example.test'),
  ('00000000-0000-0000-0000-0000000000c3', 'pro2@example.test');

do $$
declare
  up uuid := '00000000-0000-0000-0000-0000000000c1';
  uf uuid := '00000000-0000-0000-0000-0000000000c2';
  u2 uuid := '00000000-0000-0000-0000-0000000000c3';
  p1 text := repeat('a', 64);  -- pro account, device 1
  p2 text := repeat('b', 64);  -- pro account, device 2
  f1 text := repeat('c', 64);  -- free account
  q1 text := repeat('d', 64);  -- second pro account
  x1 text := repeat('e', 64);  -- not linked
  r record;
  ok boolean;
begin
  perform public.anzeigencheck_link_device(up, p1);
  perform public.anzeigencheck_link_device(up, p2);
  perform public.anzeigencheck_link_device(uf, f1);
  perform public.anzeigencheck_link_device(u2, q1);
  perform public.anzeigencheck_sync_subscription(up, 'cus_p', 'sub_p', 'active', now() + interval '30 days');
  perform public.anzeigencheck_sync_subscription(u2, 'cus_q', 'sub_q', 'active', now() + interval '30 days');

  -- Q1: shared counter, limit 3
  select * into r from public.anzeigencheck_consume_month(p1, 'check', 3);
  insert into results values ('Q1 first allowed', r.allowed and r.source = 'pro' and r.used = 1 and r.remaining = 2);
  select * into r from public.anzeigencheck_consume_month(p2, 'check', 3);
  insert into results values ('Q1 second device shares counter', r.allowed and r.used = 2);
  select * into r from public.anzeigencheck_consume_month(p1, 'check', 3);
  insert into results values ('Q1 third allowed, none left', r.allowed and r.remaining = 0);
  select * into r from public.anzeigencheck_consume_month(p2, 'check', 3);
  insert into results values ('Q1 fourth refused', not r.allowed and r.source = 'pro' and r.remaining = 0);
  insert into results values ('Q1 refusal does not count',
    (select used from anzeigencheck.monthly_usage where user_id = up and kind = 'check') = 3);
  select * into r from public.anzeigencheck_consume_month(q1, 'check', 3);
  insert into results values ('Q1 other account own counter', r.allowed and r.used = 1);
  insert into results values ('Q1 month is current Berlin month',
    (select month from anzeigencheck.monthly_usage where user_id = up and kind = 'check')
      = date_trunc('month', now() at time zone 'Europe/Berlin')::date);

  -- Q2: no Pro
  select * into r from public.anzeigencheck_consume_month(f1, 'check', 3);
  insert into results values ('Q2 free account refused', not r.allowed and r.source = 'none');
  select * into r from public.anzeigencheck_consume_month(x1, 'check', 3);
  insert into results values ('Q2 unlinked refused', not r.allowed and r.source = 'none');
  begin
    perform public.anzeigencheck_consume_month(p1, 'links', 3);
    insert into results values ('Q2 unknown kind raises', false);
  exception when invalid_parameter_value then
    insert into results values ('Q2 unknown kind raises', true);
  end;

  -- Q3: Pro quota first, then credits
  update anzeigencheck.accounts set ai_credits = 1 where user_id = up;
  select * into r from public.anzeigencheck_consume_ai(p1, 1);
  insert into results values ('Q3 pro quota first', r.allowed and r.source = 'pro' and r.remaining = 0 and r.credits = 1);
  select * into r from public.anzeigencheck_consume_ai(p2, 1);
  insert into results values ('Q3 then credit', r.allowed and r.source = 'credit' and r.credits = 0);
  select * into r from public.anzeigencheck_consume_ai(p1, 1);
  insert into results values ('Q3 pro without quota and credits refused', not r.allowed and r.source = 'pro');
  insert into results values ('Q3 credits never below 0', (select ai_credits from anzeigencheck.accounts where user_id = up) = 0);

  select * into r from public.anzeigencheck_consume_ai(f1, 30);
  insert into results values ('Q3 free without credits refused', not r.allowed and r.source = 'none');
  update anzeigencheck.accounts set ai_credits = 2 where user_id = uf;
  select * into r from public.anzeigencheck_consume_ai(f1, 30);
  insert into results values ('Q3 free uses credit', r.allowed and r.source = 'credit' and r.credits = 1);
  insert into results values ('Q3 free never touches month counter',
    not exists (select 1 from anzeigencheck.monthly_usage where user_id = uf));
  select * into r from public.anzeigencheck_consume_ai(x1, 30);
  insert into results values ('Q3 unlinked refused', not r.allowed and r.source = 'none');

  -- Q4: refunds
  ok := public.anzeigencheck_refund_ai(f1, 'credit');
  insert into results values ('Q4 refund credit', ok
    and (select ai_credits from anzeigencheck.accounts where user_id = uf) = 2);
  ok := public.anzeigencheck_refund_ai(p1, 'pro');
  insert into results values ('Q4 refund pro', ok
    and (select used from anzeigencheck.monthly_usage where user_id = up and kind = 'ai') = 0);
  ok := public.anzeigencheck_refund_ai(p1, 'pro');
  insert into results values ('Q4 refund pro never below 0', not ok
    and (select used from anzeigencheck.monthly_usage where user_id = up and kind = 'ai') = 0);
  insert into results values ('Q4 unknown source', not public.anzeigencheck_refund_ai(p1, 'gift'));

  -- Q5: grant credits
  ok := public.anzeigencheck_grant_credits(uf, 'cs_test_1', 1);
  insert into results values ('Q5 grant', ok
    and (select ai_credits from anzeigencheck.accounts where user_id = uf) = 3);
  ok := public.anzeigencheck_grant_credits(uf, 'cs_test_1', 1);
  insert into results values ('Q5 same session again ignored', not ok
    and (select ai_credits from anzeigencheck.accounts where user_id = uf) = 3);
  insert into results values ('Q5 unknown user refused',
    not public.anzeigencheck_grant_credits('00000000-0000-0000-0000-0000000000ff', 'cs_test_2', 1));
  insert into results values ('Q5 zero credits refused', not public.anzeigencheck_grant_credits(uf, 'cs_test_3', 0));
  insert into results values ('Q5 bad session id refused', not public.anzeigencheck_grant_credits(uf, 'pi_test_4', 1));
  ok := public.anzeigencheck_grant_credits(u2, 'cs_test_5', 2);
  insert into results values ('Q5 grant adds to existing account', ok
    and (select ai_credits from anzeigencheck.accounts where user_id = u2) = 2);
end;
$$;

-- Q6: my_usage as the Pro user
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', true) \gset
insert into results
  select 'Q6 own usage', checks_used = 3 and ai_used = 0 and ai_credits = 0 from public.anzeigencheck_my_usage();
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', true) \gset
insert into results
  select 'Q6 other user sees own', checks_used = 0 and ai_credits = 3 from public.anzeigencheck_my_usage();
reset role;

do $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  begin
    perform * from public.anzeigencheck_my_usage();
    insert into results values ('Q6 no session raises', false);
  exception when insufficient_privilege then
    insert into results values ('Q6 no session raises', true);
  end;
end;
$$;

-- Q7: privileges
insert into results values
  ('Q7 anon: no consume_month', not has_function_privilege('anon', 'public.anzeigencheck_consume_month(text, text, integer)', 'execute')),
  ('Q7 authenticated: no consume_month', not has_function_privilege('authenticated', 'public.anzeigencheck_consume_month(text, text, integer)', 'execute')),
  ('Q7 authenticated: no consume_ai', not has_function_privilege('authenticated', 'public.anzeigencheck_consume_ai(text, integer)', 'execute')),
  ('Q7 authenticated: no refund', not has_function_privilege('authenticated', 'public.anzeigencheck_refund_ai(text, text)', 'execute')),
  ('Q7 authenticated: no grant', not has_function_privilege('authenticated', 'public.anzeigencheck_grant_credits(uuid, text, integer)', 'execute')),
  ('Q7 anon: no my_usage', not has_function_privilege('anon', 'public.anzeigencheck_my_usage()', 'execute')),
  ('Q7 authenticated: my_usage', has_function_privilege('authenticated', 'public.anzeigencheck_my_usage()', 'execute')),
  ('Q7 service_role: consume/refund/grant', has_function_privilege('service_role', 'public.anzeigencheck_consume_month(text, text, integer)', 'execute')
    and has_function_privilege('service_role', 'public.anzeigencheck_consume_ai(text, integer)', 'execute')
    and has_function_privilege('service_role', 'public.anzeigencheck_refund_ai(text, text)', 'execute')
    and has_function_privilege('service_role', 'public.anzeigencheck_grant_credits(uuid, text, integer)', 'execute')),
  ('Q7 no table read', not has_table_privilege('authenticated', 'anzeigencheck.monthly_usage', 'select')
    and not has_table_privilege('anon', 'anzeigencheck.monthly_usage', 'select')
    and not has_table_privilege('authenticated', 'anzeigencheck.credit_purchases', 'select')
    and not has_table_privilege('anon', 'anzeigencheck.credit_purchases', 'select'));

-- Q8: cascade
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c2';
insert into results values ('Q8 cascade on user delete',
  not exists (select 1 from anzeigencheck.monthly_usage where user_id = '00000000-0000-0000-0000-0000000000c2')
  and not exists (select 1 from anzeigencheck.credit_purchases where user_id = '00000000-0000-0000-0000-0000000000c2'));

select name, ok from results where not ok;
select 'ALL OK' as result, bool_and(ok) from results;

rollback;
