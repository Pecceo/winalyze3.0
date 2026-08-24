begin;

select plan(20);

-- plpgsql_check cannot resolve these function-local temporary relations, so
-- prove the real execution paths instead of suppressing its diagnostics.
select lives_ok(
  $$ select public.enqueue_due_match_overviews(now(), 1) $$,
  'match overview scheduler resolves its temporary candidate table'
);
select lives_ok(
  $$ select public.fn_rebuild_calibration_run('pgtap_probe', 365, 1, 0.1) $$,
  'legacy calibration rebuild resolves tmp_s'
);
select lives_ok(
  $$ select public.fn_rebuild_team_elo(20, 60, 1500) $$,
  'team Elo rebuild resolves _elo'
);
select lives_ok(
  $$ select public.rebuild_prediction_calibration_buckets_for_model('pgtap_probe', 1, 0.1, 365) $$,
  'calibration rebuild resolves tmp_prediction_calibration_source'
);
select lives_ok(
  $$ select public.rebuild_prediction_calibration_buckets_for_model_v2('pgtap_probe', 1, 0.1, 365, 1, true, 1) $$,
  'calibration rebuild v2 resolves tmp_calibration_source'
);
select lives_ok(
  $$ select public.rebuild_prediction_calibration_buckets_for_model_v3('pgtap_probe', 1, 0.1, 365, 1, false, 1, 0) $$,
  'calibration rebuild v3 resolves its temporary source tables'
);
select lives_ok(
  $$ select * from public.upsert_prediction_emissions_stats_v24('[]'::jsonb) $$,
  'prediction emission upsert resolves its normalized temporary table'
);

select lives_ok(
  $$ select public.refresh_prediction_calibration_buckets() $$,
  'legacy calibration refresh delegates to the current run-scoped rebuild'
);
select lives_ok(
  $$ select public.sync_prediction_ai_settlement_from_emissions(null) $$,
  'prediction AI settlement sync uses the text outcome contract'
);
select throws_ok(
  $$ select public.get_match_ai_context(-2147483648) $$,
  'P0001',
  'Fixture -2147483648 non trovata',
  'match AI context reaches its documented not-found boundary'
);

insert into public.fixtures (id, status, score_home, score_away)
values (-2147483647, 'FT', 1, 1);

insert into public.prediction_emissions (
  fixture_id,
  card_id,
  prediction_key,
  scope,
  market_key,
  direction,
  prob,
  odd_id,
  odds_decimal
)
values (
  -2147483647,
  'pgtap-probe-card',
  'pgtap-probe-key',
  'match',
  'BTTS',
  'yes',
  0.6,
  -1,
  2.25
);

select lives_ok(
  $$ select public.settle_prediction_emissions_for_fixture(-2147483647) $$,
  'fixture settlement writes the current plural settlement table contract'
);
select is(
  (select settlement_status from public.prediction_emissions where prediction_key = 'pgtap-probe-key'),
  'win',
  'settled emission status is the canonical text outcome'
);
select is(
  (select settlement_result from public.prediction_emissions where prediction_key = 'pgtap-probe-key'),
  'win',
  'settled emission result is win'
);
select is(
  (
    select s.outcome
    from public.prediction_settlements s
    join public.prediction_emissions e on e.id = s.emission_id
    where e.prediction_key = 'pgtap-probe-key'
  ),
  'win',
  'normalized settlement outcome is win'
);
select is(
  (
    select s.profit_per_unit
    from public.prediction_settlements s
    join public.prediction_emissions e on e.id = s.emission_id
    where e.prediction_key = 'pgtap-probe-key'
  ),
  1.25::numeric,
  'winning settlement records decimal-odds unit profit'
);
select is(
  (
    select count(*)::integer
    from public.prediction_settlements s
    join public.prediction_emissions e on e.id = s.emission_id
    where e.prediction_key = 'pgtap-probe-key'
  ),
  1,
  'settlement is linked once by emission id'
);

select ok(
  position(
    'public.prediction_settlement('
    in pg_get_functiondef('public.settle_prediction_emissions_for_fixture(bigint)'::regprocedure)
  ) = 0,
  'settlement function contains no obsolete singular table reference'
);
select ok(
  position(
    'sofascore_url'
    in pg_get_functiondef('public.get_match_ai_context(integer)'::regprocedure)
  ) = 0,
  'match AI context contains no removed fixture column reference'
);
select ok(
  position(
    'is_winning = true'
    in pg_get_functiondef('public.refresh_prediction_calibration_buckets()'::regprocedure)
  ) = 0
  and position(
    'is_winning = false'
    in pg_get_functiondef('public.refresh_prediction_calibration_buckets()'::regprocedure)
  ) = 0,
  'calibration refresh contains no boolean comparison against text outcomes'
);
select ok(
  pg_get_function_result('public.settle_prediction_emissions_for_fixture(bigint)'::regprocedure) = 'jsonb'
  and pg_get_function_result('public.sync_prediction_ai_settlement_from_emissions(integer)'::regprocedure) = 'integer'
  and pg_get_function_result('public.get_match_ai_context(integer)'::regprocedure) = 'jsonb',
  'repaired functions preserve their published result signatures'
);

select * from finish();

rollback;
