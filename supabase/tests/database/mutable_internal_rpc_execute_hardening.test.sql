begin;

select plan(9);

create temporary table mutable_rpc_targets(signature text primary key) on commit drop;

insert into mutable_rpc_targets(signature)
values
  ('public.capture_emission_closing_lines_for_fixture(integer)'),
  ('public.finalize_shadow_run(bigint,boolean)'),
  ('public.fn_capture_feature_snapshots(interval)'),
  ('public.fn_rebuild_team_elo(numeric,numeric,numeric)'),
  ('public.fn_refresh_team_quality_stats()'),
  ('public.fn_refresh_team_xg_stats()'),
  ('public.fn_upsert_feature_snapshot(jsonb)'),
  ('public.ingest_premium_odds_payload(jsonb)'),
  ('public.prediction_emissions_insert_upsert_guard()'),
  ('public.rebuild_prediction_calibration_buckets_for_model_v2(text,integer,numeric,integer,integer,boolean,integer)'),
  ('public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)'),
  ('public.rebuild_prediction_calibration_buckets()'),
  ('public.recompute_player_aggregates_for_player_team(integer,integer,integer,integer)'),
  ('public.recompute_team_stats_for_team(integer,integer,integer)'),
  ('public.refresh_player_per90_stats()'),
  ('public.refresh_prediction_calibration_buckets()'),
  ('public.refresh_referee_statistics_key(integer,integer,integer)'),
  ('public.refresh_referee_team_statistics_key(integer,integer,integer,integer)'),
  ('public.settle_prediction_emissions_for_fixture(bigint)'),
  ('public.snapshot_production_emissions_for_run(bigint)'),
  ('public.start_shadow_run(integer,text,text,integer,timestamp with time zone)'),
  ('public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text)'),
  ('public.sync_fixture_formation(bigint,bigint)'),
  ('public.sync_lineups_for_fixture(bigint,jsonb)'),
  ('public.sync_prediction_ai_settlement_from_emissions(integer)'),
  ('public.sync_team_players(integer,jsonb)'),
  ('public.trg_delete_premium_odds_on_fixture_finished()'),
  ('public.trg_fixtures_provision_referee()'),
  ('public.trg_lineups_sync_fixtures_formation()'),
  ('public.upsert_ai_shadow_emissions(bigint,text,jsonb)'),
  ('public.upsert_fixtures_batch(jsonb)'),
  ('public.upsert_jsonb_rows(regclass,jsonb,text[])'),
  ('public.upsert_prediction_emissions_stats_v24(jsonb)'),
  ('public.upsert_team_goal_split_columns(text,integer,integer,integer,text,integer)');

select is(
  (select count(*)::integer from mutable_rpc_targets),
  34,
  'the hardened mutable routine inventory remains explicit and complete'
);

select is(
  (select count(*)::integer from mutable_rpc_targets where to_regprocedure(signature) is not null),
  34,
  'all targeted full signatures exist'
);

select is(
  (
    select count(*)::integer
    from mutable_rpc_targets
    cross join unnest(array['public', 'anon', 'authenticated']) role_name
    where has_function_privilege(role_name, signature::regprocedure, 'EXECUTE')
  ),
  0,
  'PUBLIC and both client roles have no EXECUTE on internal mutable routines'
);

select is(
  (
    select count(*)::integer
    from mutable_rpc_targets
    where has_function_privilege('service_role', signature::regprocedure, 'EXECUTE')
  ),
  34,
  'service_role retains EXECUTE on every internal mutable routine'
);

select is(
  (
    select count(*)::integer
    from mutable_rpc_targets
    where has_function_privilege('postgres', signature::regprocedure, 'EXECUTE')
  ),
  34,
  'the database owner retains EXECUTE on every internal mutable routine'
);

select is(
  (
    select count(*)::integer
    from mutable_rpc_targets target
    join pg_proc p on p.oid = target.signature::regprocedure
    where not p.prosecdef
  ),
  34,
  'the hardened routines remain SECURITY INVOKER'
);

select is(
  (
    select count(*)::integer
    from pg_trigger t
    where not t.tgisinternal
      and t.tgfoid in (
        'public.prediction_emissions_insert_upsert_guard()'::regprocedure,
        'public.trg_delete_premium_odds_on_fixture_finished()'::regprocedure,
        'public.trg_fixtures_provision_referee()'::regprocedure,
        'public.trg_lineups_sync_fixtures_formation()'::regprocedure
      )
  ),
  4,
  'all trigger bindings remain active after direct EXECUTE revocation'
);

select lives_ok(
  $$ select public.settle_prediction_emissions_for_fixture(-2147483648) $$,
  'owner execution and the repaired settlement contract remain available'
);

select ok(
  to_regprocedure('public.refresh_standings_for_context(integer,integer,integer)') is null,
  'Legacy standings refresh function remains removed'
);

select * from finish();

rollback;
