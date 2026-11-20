begin;

select plan(32);

select is(
  (
    select column_default
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'plan_id'
  ),
  '''bronze''::text',
  'new profiles default to the Bronze plan'
);

insert into public.countries (id, name, code)
values (-2147483000, 'WinAI entitlement probe', 'XA')
on conflict (id) do nothing;

select is(
  (
    select count(*)::integer
    from pg_trigger t
    where t.tgrelid = 'auth.users'::regclass
      and t.tgname = 'on_auth_user_created'
      and not t.tgisinternal
      and t.tgenabled = 'O'
      and t.tgfoid = 'public.handle_new_user()'::regprocedure
      and pg_get_triggerdef(t.oid, true) = 'CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user()'
  ),
  1,
  'the replay installs exactly one enabled production signup trigger before signup is tested'
);

insert into auth.users (id, email, raw_user_meta_data)
values (
  '00000000-0000-4000-8000-000000000101'::uuid,
  'winai-entitlement-probe@example.invalid',
  jsonb_build_object(
    'username', 'WinAiProbe',
    'birth_date', '1990-01-01',
    'country_id', -2147483000,
    'locale', 'it',
    'plan_id', 'gold'
  )
);

select is(
  (
    select plan_id
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000101'::uuid
  ),
  'bronze',
  'hostile signup metadata cannot select a paid plan'
);

select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'INSERT'),
  'authenticated has no table-wide profile INSERT privilege'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'username', 'INSERT'),
  'authenticated may insert a username for its own profile'
);
select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'plan_id', 'INSERT'),
  'authenticated cannot insert a profile plan'
);
select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'UPDATE'),
  'authenticated has no table-wide profile UPDATE privilege'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'username', 'UPDATE'),
  'authenticated may update its username'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'birth_date', 'UPDATE'),
  'authenticated may update its birth date'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'country_id', 'UPDATE'),
  'authenticated may update its country'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'locale', 'UPDATE'),
  'authenticated may update its locale'
);
select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'plan_id', 'UPDATE'),
  'authenticated cannot update its profile plan'
);

select ok(
  not has_schema_privilege('authenticated', 'private', 'USAGE'),
  'authenticated cannot use the private implementation schema'
);
select is(
  (
    select count(*)::integer
    from (
      values
        ('private.get_winai_valuebets_page(integer,text,text)'::regprocedure),
        ('private.get_winai_bankroll_bets_page(integer,text)'::regprocedure),
        ('private.get_winai_dashboard_metrics()'::regprocedure),
        ('private.get_winai_schedina_candidates(integer)'::regprocedure)
    ) as functions(signature)
    where has_function_privilege('authenticated', signature, 'EXECUTE')
  ),
  0,
  'authenticated cannot execute any private WinAI implementation'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'private.require_winai_gold_entitlement()'::regprocedure,
    'EXECUTE'
  ),
  'authenticated cannot invoke the private entitlement helper'
);

select is(
  (
    select count(*)::integer
    from (
      values
        ('public.get_winai_valuebets_page(integer,text,text)'::regprocedure),
        ('public.get_winai_bankroll_bets_page(integer,text)'::regprocedure),
        ('public.get_winai_dashboard_metrics()'::regprocedure),
        ('public.get_winai_schedina_candidates(integer)'::regprocedure)
    ) as functions(signature)
    where has_function_privilege('authenticated', signature, 'EXECUTE')
  ),
  4,
  'authenticated retains the four stable public WinAI RPC signatures'
);
select is(
  (
    select count(*)::integer
    from (
      values
        ('public.get_winai_valuebets_page(integer,text,text)'::regprocedure),
        ('public.get_winai_bankroll_bets_page(integer,text)'::regprocedure),
        ('public.get_winai_dashboard_metrics()'::regprocedure),
        ('public.get_winai_schedina_candidates(integer)'::regprocedure)
    ) as functions(signature)
    where has_function_privilege('anon', signature, 'EXECUTE')
  ),
  0,
  'anonymous callers cannot execute WinAI RPCs'
);
select is(
  (
    select count(*)::integer
    from (
      values
        ('public.get_winai_valuebets_page(integer,text,text)'::regprocedure),
        ('public.get_winai_bankroll_bets_page(integer,text)'::regprocedure),
        ('public.get_winai_dashboard_metrics()'::regprocedure),
        ('public.get_winai_schedina_candidates(integer)'::regprocedure)
    ) as functions(signature)
    where has_function_privilege('service_role', signature, 'EXECUTE')
  ),
  4,
  'service role retains every public WinAI RPC'
);

select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000101',
    'role', 'authenticated'
  )::text,
  true
);
set local role authenticated;

select throws_ok(
  $$ select public.get_winai_valuebets_page(1, null, null) $$,
  '42501',
  'winai:gold_entitlement_required',
  'Bronze users cannot read WinAI valuebets'
);
select throws_ok(
  $$ select public.get_winai_bankroll_bets_page(1, null) $$,
  '42501',
  'winai:gold_entitlement_required',
  'Bronze users cannot read WinAI bankroll history'
);
select throws_ok(
  $$ select public.get_winai_dashboard_metrics() $$,
  '42501',
  'winai:gold_entitlement_required',
  'Bronze users cannot compute WinAI dashboard metrics'
);
select throws_ok(
  $$ select public.get_winai_schedina_candidates(1) $$,
  '42501',
  'winai:gold_entitlement_required',
  'Bronze users cannot read WinAI schedina candidates'
);
select lives_ok(
  $$ update public.profiles set locale = 'en' where id = auth.uid() $$,
  'authenticated owners can still update an allowed profile column'
);

reset role;
select is(
  (
    select locale
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000101'::uuid
  ),
  'en',
  'the allowed owner profile update persists inside the test transaction'
);

update public.profiles
set plan_id = 'gold'
where id = '00000000-0000-4000-8000-000000000101'::uuid;

select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000101',
    'role', 'authenticated'
  )::text,
  true
);
set local role authenticated;

select lives_ok(
  $$ select public.get_winai_valuebets_page(1, null, null) $$,
  'a server-assigned Gold user can read WinAI valuebets'
);
select lives_ok(
  $$ select public.get_winai_bankroll_bets_page(1, null) $$,
  'a server-assigned Gold user can read WinAI bankroll history'
);
select lives_ok(
  $$ select public.get_winai_dashboard_metrics() $$,
  'a server-assigned Gold user can compute WinAI dashboard metrics'
);
select lives_ok(
  $$ select public.get_winai_schedina_candidates(1) $$,
  'a server-assigned Gold user can read WinAI schedina candidates'
);

reset role;
select set_config(
  'request.jwt.claims',
  jsonb_build_object('role', 'service_role')::text,
  true
);
set local role service_role;

select lives_ok(
  $$ select public.get_winai_valuebets_page(1, null, null) $$,
  'service-role JWTs retain WinAI valuebet access'
);
select lives_ok(
  $$ select public.get_winai_bankroll_bets_page(1, null) $$,
  'service-role JWTs retain WinAI bankroll access'
);
select lives_ok(
  $$ select public.get_winai_dashboard_metrics() $$,
  'service-role JWTs retain WinAI dashboard access'
);
select lives_ok(
  $$ select public.get_winai_schedina_candidates(1) $$,
  'service-role JWTs retain WinAI schedina access'
);

reset role;
select * from finish();

rollback;
