begin;

select plan(24);

select ok(
  not pg_catalog.has_table_privilege('anon', 'public.prediction_emissions', 'SELECT'),
  'anon cannot select prediction emissions'
);
select ok(
  not pg_catalog.has_table_privilege('anon', 'public.prediction_emissions', 'INSERT'),
  'anon cannot insert prediction emissions'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_emissions', 'SELECT'),
  'authenticated cannot select prediction emissions'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_emissions', 'INSERT'),
  'authenticated cannot insert prediction emissions'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_emissions', 'UPDATE'),
  'authenticated cannot update prediction emissions'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_emissions', 'DELETE'),
  'authenticated cannot delete prediction emissions'
);

select ok(
  not pg_catalog.has_table_privilege('anon', 'public.prediction_settlements', 'SELECT'),
  'anon cannot select prediction settlements'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_settlements', 'SELECT'),
  'authenticated cannot select prediction settlements'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_settlements', 'INSERT'),
  'authenticated cannot insert prediction settlements'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_settlements', 'UPDATE'),
  'authenticated cannot update prediction settlements'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_settlements', 'DELETE'),
  'authenticated cannot delete prediction settlements'
);

select ok(
  not pg_catalog.has_table_privilege('anon', 'public.prediction_calibrators', 'SELECT'),
  'anon cannot select prediction calibrators'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_calibrators', 'SELECT'),
  'authenticated cannot select prediction calibrators'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_calibrators', 'INSERT'),
  'authenticated cannot insert prediction calibrators'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_calibrators', 'UPDATE'),
  'authenticated cannot update prediction calibrators'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'public.prediction_calibrators', 'DELETE'),
  'authenticated cannot delete prediction calibrators'
);

select is(
  (
    select count(*)::integer
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in (
        'prediction_emissions',
        'prediction_settlements',
        'prediction_calibrators'
      )
  ),
  0,
  'prediction pipeline tables expose no client RLS policy'
);

select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_emissions', 'SELECT'),
  'service role can read prediction emissions'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_emissions', 'INSERT'),
  'service role can insert prediction emissions'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_emissions', 'UPDATE'),
  'service role can update prediction emissions'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_settlements', 'SELECT'),
  'service role can read prediction settlements'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_settlements', 'INSERT'),
  'service role can insert prediction settlements'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_calibrators', 'SELECT'),
  'service role can read prediction calibrators'
);
select ok(
  pg_catalog.has_table_privilege('service_role', 'public.prediction_calibrators', 'INSERT'),
  'service role can write prediction calibrators'
);

select * from finish();

rollback;
