begin;

select plan(27);

insert into public.fixtures (id, date, status)
values
  (-2147483200, clock_timestamp() + interval '2 days', 'NS'),
  (-2147483201, clock_timestamp() + interval '2 days', 'NS');

select is(
  (select count(*)::integer from public.get_fixture_goal_model_canonical_emission(-2147483201, 'classic_goal_1x2')),
  0,
  'read contract returns no row when no canonical emission exists'
);

select ok(
  not has_table_privilege('authenticated', 'public.fixture_goal_model_emissions', 'SELECT')
  and not has_table_privilege('authenticated', 'public.fixture_goal_model_emissions', 'INSERT'),
  'authenticated has no direct fixture goal emission table access'
);

select ok(
  has_table_privilege('service_role', 'public.fixture_goal_model_emissions', 'INSERT')
  and has_function_privilege('service_role', 'public.emit_fixture_goal_model_emission(integer,text,text,text,text,numeric,numeric,timestamp with time zone,timestamp with time zone)', 'EXECUTE'),
  'service role retains writer access'
);

select ok(
  not has_function_privilege('authenticated', 'public.emit_fixture_goal_model_emission(integer,text,text,text,text,numeric,numeric,timestamp with time zone,timestamp with time zone)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.get_fixture_goal_model_canonical_emission(integer,text)', 'EXECUTE'),
  'authenticated cannot invoke writer or read RPC before the reader authorization wave'
);

set local role authenticated;
select throws_ok(
  $$ insert into public.fixture_goal_model_emissions (fixture_id, model_family, raw_model_version, run_key, lambda_home, lambda_away, generated_at, inputs_as_of) values (-2147483200, 'classic_goal_1x2', 'goal-v1', 'unauthorized', 1.2, 0.9, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '42501',
  'permission denied for table fixture_goal_model_emissions',
  'authenticated direct write is denied'
);
reset role;

select throws_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'null-home', null, null, 0.9, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '22023',
  'fixture_goal_model_emissions: lambda pair must be finite and strictly positive',
  'null lambda_home is rejected'
);

select throws_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'null-away', null, 1.2, null, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '22023',
  'fixture_goal_model_emissions: lambda pair must be finite and strictly positive',
  'null lambda_away is rejected'
);

select throws_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'zero', null, 0, 0.9, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '22023',
  'fixture_goal_model_emissions: lambda pair must be finite and strictly positive',
  'non-positive lambda is rejected'
);

select throws_ok(
  $$ insert into public.fixture_goal_model_emissions (fixture_id, model_family, raw_model_version, run_key, lambda_home, lambda_away, generated_at, inputs_as_of) values (-2147483200, 'classic_goal_1x2', 'goal-v1', 'nan', 'NaN'::numeric, 0.9, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '23514',
  'new row for relation "fixture_goal_model_emissions" violates check constraint "fixture_goal_model_emissions_lambda_pair_check"',
  'NaN lambda is rejected by the table constraint'
);

select throws_ok(
  $$ insert into public.fixture_goal_model_emissions (fixture_id, model_family, raw_model_version, run_key, lambda_home, lambda_away, generated_at, inputs_as_of) values (-2147483200, 'classic_goal_1x2', 'goal-v1', 'infinity', 'Infinity'::numeric, 0.9, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  '22003',
  'numeric field overflow',
  'infinite lambda is rejected by the numeric column type'
);

select throws_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'kickoff', null, 1.2, 0.9, (select date from public.fixtures where id = -2147483200), clock_timestamp() - interval '1 minute') $$,
  '22023',
  'fixture_goal_model_emissions: canonical emission must be generated before kickoff',
  'generation exactly at kickoff is rejected'
);

set local role service_role;

select lives_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'run-1', null, 1.2, 0.9, clock_timestamp() - interval '20 minutes', clock_timestamp() - interval '21 minutes') $$,
  'service-owned writer inserts a valid canonical emission'
);

reset role;

select is(
  (select count(*)::integer from public.fixture_goal_model_emissions where fixture_id = -2147483200 and status = 'canonical'),
  1,
  'one canonical row exists after the first run'
);

select is(
  (select lambda_home from public.get_fixture_goal_model_canonical_emission(-2147483200, 'classic_goal_1x2')),
  1.2::numeric,
  'read contract returns the canonical lambda_home'
);

select throws_ok(
  $$ insert into public.fixture_goal_model_emissions (fixture_id, model_family, raw_model_version, run_key, lambda_home, lambda_away, generated_at, inputs_as_of) values (-2147483200, 'classic_goal_1x2', 'goal-v1', 'direct-second-canonical', 1.3, 0.8, clock_timestamp() - interval '19 minutes', clock_timestamp() - interval '20 minutes') $$,
  '23505',
  'duplicate key value violates unique constraint "fixture_goal_model_emissions_canonical_uidx"',
  'partial unique index blocks a second canonical row'
);

select lives_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v2', 'run-2', null, 1.4, 0.8, clock_timestamp() - interval '10 minutes', clock_timestamp() - interval '11 minutes') $$,
  'new run atomically supersedes the previous canonical row'
);

select is(
  (select count(*)::integer from public.fixture_goal_model_emissions where fixture_id = -2147483200 and status = 'canonical'),
  1,
  'writer leaves exactly one canonical row after supersession'
);

select is(
  (select lambda_home from public.fixture_goal_model_emissions where fixture_id = -2147483200 and run_key = 'run-1'),
  1.2::numeric,
  'superseded row retains its immutable lambda payload'
);

select ok(
  exists (
    select 1
    from public.fixture_goal_model_emissions old_row
    join public.fixture_goal_model_emissions new_row on new_row.id = old_row.superseded_by_id
    where old_row.fixture_id = -2147483200
      and old_row.run_key = 'run-1'
      and old_row.status = 'superseded'
      and old_row.superseded_at is not null
      and new_row.run_key = 'run-2'
      and new_row.status = 'canonical'
  ),
  'superseded_by_id and lifecycle metadata point to the new canonical row'
);

select throws_ok(
  $$ update public.fixture_goal_model_emissions set lambda_home = 2.0 where fixture_id = -2147483200 and run_key = 'run-2' $$,
  'P0001',
  'fixture_goal_model_emissions: prediction payload is immutable',
  'lambda_home cannot be rewritten'
);

select throws_ok(
  $$ update public.fixture_goal_model_emissions set raw_model_version = 'goal-v3' where fixture_id = -2147483200 and run_key = 'run-2' $$,
  'P0001',
  'fixture_goal_model_emissions: prediction payload is immutable',
  'raw_model_version cannot be rewritten'
);

select throws_ok(
  $$ select public.emit_fixture_goal_model_emission(-2147483200, 'classic_goal_1x2', 'goal-v1', 'run-1', null, 1.5, 0.7, clock_timestamp() - interval '5 minutes', clock_timestamp() - interval '6 minutes') $$,
  '23505',
  'duplicate key value violates unique constraint "fixture_goal_model_emissions_run_uidx"',
  'duplicate fixture/model/version/run_key is rejected'
);

select ok(
  position('pg_advisory_xact_lock' in pg_get_functiondef('public.emit_fixture_goal_model_emission(integer,text,text,text,text,numeric,numeric,timestamp with time zone,timestamp with time zone)'::regprocedure)) > 0,
  'writer serializes same-fixture calls with a transaction advisory lock'
);

select ok(
  exists (
    select 1
    from pg_index index_definition
    where index_definition.indexrelid = 'public.fixture_goal_model_emissions_canonical_uidx'::regclass
      and index_definition.indisunique
      and pg_get_expr(index_definition.indpred, index_definition.indrelid) = '(status = ''canonical''::text)'
  ),
  'canonical uniqueness remains the final database integrity barrier'
);

do $$
begin
  begin
    perform public.emit_fixture_goal_model_emission(
      -2147483201,
      'classic_goal_1x2',
      'goal-v1',
      'rolled-back-run',
      null,
      1.1,
      0.9,
      clock_timestamp() - interval '10 minutes',
      clock_timestamp() - interval '11 minutes'
    );
    raise exception 'force subtransaction rollback';
  exception
    when others then
      null;
  end;
end;
$$;

select is(
  (select count(*)::integer from public.fixture_goal_model_emissions where fixture_id = -2147483201),
  0,
  'rollback leaves no partially written lifecycle state'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.fixture_goal_model_emissions'::regclass),
  'RLS is enabled on the fixture goal model source table'
);

select is(
  pg_get_function_result('public.get_fixture_goal_model_canonical_emission(integer,text)'::regprocedure),
  'TABLE(emission_id bigint, fixture_id integer, model_family text, raw_model_version text, run_key text, config_hash text, lambda_home numeric, lambda_away numeric, generated_at timestamp with time zone, inputs_as_of timestamp with time zone)',
  'read RPC exposes the documented canonical provenance signature'
);

select * from finish();

rollback;
