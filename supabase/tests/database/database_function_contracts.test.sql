begin;

select plan(28);

-- Runtime execution remains the primary behavior contract. Inline table pragmas
-- separately teach plpgsql_check the exact temporary relation shapes without
-- disabling or filtering any of the subsequent static checks.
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

select ok(
  position(
    'pragma:table: [pg_temp].match_overview_due_candidates'
    in lower(pg_get_functiondef('public.enqueue_due_match_overviews(timestamp with time zone,integer)'::regprocedure))
  ) > 0,
  'match overview scheduler declares its temporary candidate shape to plpgsql_check'
);
select ok(
  position(
    'pragma:table: tmp_s'
    in lower(pg_get_functiondef('public.fn_rebuild_calibration_run(text,integer,integer,numeric)'::regprocedure))
  ) > 0,
  'legacy calibration rebuild declares tmp_s to plpgsql_check'
);
select ok(
  position(
    'pragma:table: _elo'
    in lower(pg_get_functiondef('public.fn_rebuild_team_elo(numeric,numeric,numeric)'::regprocedure))
  ) > 0,
  'team Elo rebuild declares its sequential temporary state to plpgsql_check'
);
select ok(
  position(
    'pragma:table: tmp_prediction_calibration_source'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'::regprocedure))
  ) > 0
  and position(
    'pragma:table: tmp_prediction_calibration_specific'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'::regprocedure))
  ) > 0
  and position(
    'pragma:table: tmp_prediction_calibration_selection_defaults'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'::regprocedure))
  ) > 0
  and position(
    'pragma:table: tmp_prediction_calibration_market_defaults'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'::regprocedure))
  ) > 0,
  'calibration rebuild declares all four temporary relations to plpgsql_check'
);
select ok(
  position(
    'pragma:table: tmp_calibration_source'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model_v2(text,integer,numeric,integer,integer,boolean,integer)'::regprocedure))
  ) > 0,
  'calibration rebuild v2 declares its temporary source to plpgsql_check'
);
select ok(
  position(
    'pragma:table: tmp_calibration_source('
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)'::regprocedure))
  ) > 0
  and position(
    'pragma:table: tmp_calibration_source_bucketed'
    in lower(pg_get_functiondef('public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)'::regprocedure))
  ) > 0,
  'calibration rebuild v3 declares both temporary relations to plpgsql_check'
);
select ok(
  position(
    'pragma:table: [pg_temp]._ai_stats_v24_emissions_norm'
    in lower(pg_get_functiondef('public.upsert_prediction_emissions_stats_v24(jsonb)'::regprocedure))
  ) > 0,
  'prediction emission upsert declares its normalized temporary relation to plpgsql_check'
);
select is(
  (
    select count(*)::integer
    from unnest(array[
      'public.enqueue_due_match_overviews(timestamp with time zone,integer)'::regprocedure,
      'public.fn_rebuild_calibration_run(text,integer,integer,numeric)'::regprocedure,
      'public.fn_rebuild_team_elo(numeric,numeric,numeric)'::regprocedure,
      'public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'::regprocedure,
      'public.rebuild_prediction_calibration_buckets_for_model_v2(text,integer,numeric,integer,integer,boolean,integer)'::regprocedure,
      'public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)'::regprocedure,
      'public.upsert_prediction_emissions_stats_v24(jsonb)'::regprocedure
    ]) as target(function_oid)
    where position('plpgsql_check_pragma(' in lower(pg_get_functiondef(function_oid))) > 0
  ),
  0,
  'temporary-table contracts add no runtime dependency on the lint extension'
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
