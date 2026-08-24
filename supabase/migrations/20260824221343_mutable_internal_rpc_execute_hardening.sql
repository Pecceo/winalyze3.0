-- Close direct client EXECUTE on internal mutable routines that have no
-- application, Edge Function, script, function, or cron caller requiring a
-- client role. Keep service_role and owner execution intact.
begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

do $precheck$
declare
  v_signatures constant text[] := array[
    'public.capture_emission_closing_lines_for_fixture(integer)',
    'public.finalize_shadow_run(bigint,boolean)',
    'public.fn_capture_feature_snapshots(interval)',
    'public.fn_rebuild_team_elo(numeric,numeric,numeric)',
    'public.fn_refresh_team_quality_stats()',
    'public.fn_refresh_team_xg_stats()',
    'public.fn_upsert_feature_snapshot(jsonb)',
    'public.ingest_premium_odds_payload(jsonb)',
    'public.prediction_emissions_insert_upsert_guard()',
    'public.rebuild_prediction_calibration_buckets_for_model_v2(text,integer,numeric,integer,integer,boolean,integer)',
    'public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)',
    'public.rebuild_prediction_calibration_buckets()',
    'public.recompute_player_aggregates_for_player_team(integer,integer,integer,integer)',
    'public.recompute_team_stats_for_team(integer,integer,integer)',
    'public.refresh_player_per90_stats()',
    'public.refresh_prediction_calibration_buckets()',
    'public.refresh_referee_statistics_key(integer,integer,integer)',
    'public.refresh_referee_team_statistics_key(integer,integer,integer,integer)',
    'public.refresh_standings_for_context(integer,integer,integer)',
    'public.settle_prediction_emissions_for_fixture(bigint)',
    'public.snapshot_production_emissions_for_run(bigint)',
    'public.start_shadow_run(integer,text,text,integer,timestamp with time zone)',
    'public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text)',
    'public.sync_fixture_formation(bigint,bigint)',
    'public.sync_lineups_for_fixture(bigint,jsonb)',
    'public.sync_prediction_ai_settlement_from_emissions(integer)',
    'public.sync_team_players(integer,jsonb)',
    'public.trg_delete_premium_odds_on_fixture_finished()',
    'public.trg_fixtures_provision_referee()',
    'public.trg_lineups_sync_fixtures_formation()',
    'public.upsert_ai_shadow_emissions(bigint,text,jsonb)',
    'public.upsert_fixtures_batch(jsonb)',
    'public.upsert_jsonb_rows(regclass,jsonb,text[])',
    'public.upsert_prediction_emissions_stats_v24(jsonb)',
    'public.upsert_team_goal_split_columns(text,integer,integer,integer,text,integer)'
  ];
  v_missing text;
  v_invalid_mode text;
  v_missing_service text;
begin
  select string_agg(signature, ', ' order by signature)
  into v_missing
  from unnest(v_signatures) signature
  where to_regprocedure(signature) is null;

  if v_missing is not null then
    raise exception 'mutable RPC ACL precheck: missing routines: %', v_missing;
  end if;

  select string_agg(p.oid::regprocedure::text, ', ' order by p.oid::regprocedure::text)
  into v_invalid_mode
  from unnest(v_signatures) signature
  join pg_proc p on p.oid = signature::regprocedure
  where p.prosecdef;

  if v_invalid_mode is not null then
    raise exception 'mutable RPC ACL precheck: expected SECURITY INVOKER: %', v_invalid_mode;
  end if;

  select string_agg(signature, ', ' order by signature)
  into v_missing_service
  from unnest(v_signatures) signature
  where not has_function_privilege('service_role', signature::regprocedure, 'EXECUTE');

  if v_missing_service is not null then
    raise exception 'mutable RPC ACL precheck: service_role lacks EXECUTE: %', v_missing_service;
  end if;
end;
$precheck$;

revoke execute on function public.capture_emission_closing_lines_for_fixture(integer) from public, anon, authenticated;
revoke execute on function public.finalize_shadow_run(bigint, boolean) from public, anon, authenticated;
revoke execute on function public.fn_capture_feature_snapshots(interval) from public, anon, authenticated;
revoke execute on function public.fn_rebuild_team_elo(numeric, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.fn_refresh_team_quality_stats() from public, anon, authenticated;
revoke execute on function public.fn_refresh_team_xg_stats() from public, anon, authenticated;
revoke execute on function public.fn_upsert_feature_snapshot(jsonb) from public, anon, authenticated;
revoke execute on function public.ingest_premium_odds_payload(jsonb) from public, anon, authenticated;
revoke execute on function public.prediction_emissions_insert_upsert_guard() from public, anon, authenticated;
revoke execute on function public.rebuild_prediction_calibration_buckets_for_model_v2(text, integer, numeric, integer, integer, boolean, integer) from public, anon, authenticated;
revoke execute on function public.rebuild_prediction_calibration_buckets_for_model(text, integer, numeric, integer) from public, anon, authenticated;
revoke execute on function public.rebuild_prediction_calibration_buckets() from public, anon, authenticated;
revoke execute on function public.recompute_player_aggregates_for_player_team(integer, integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.recompute_team_stats_for_team(integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.refresh_player_per90_stats() from public, anon, authenticated;
revoke execute on function public.refresh_prediction_calibration_buckets() from public, anon, authenticated;
revoke execute on function public.refresh_referee_statistics_key(integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.refresh_referee_team_statistics_key(integer, integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.refresh_standings_for_context(integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.settle_prediction_emissions_for_fixture(bigint) from public, anon, authenticated;
revoke execute on function public.snapshot_production_emissions_for_run(bigint) from public, anon, authenticated;
revoke execute on function public.start_shadow_run(integer, text, text, integer, timestamp with time zone) from public, anon, authenticated;
revoke execute on function public.sync_fixture_complete(jsonb, jsonb, jsonb, jsonb, jsonb, text) from public, anon, authenticated;
revoke execute on function public.sync_fixture_formation(bigint, bigint) from public, anon, authenticated;
revoke execute on function public.sync_lineups_for_fixture(bigint, jsonb) from public, anon, authenticated;
revoke execute on function public.sync_prediction_ai_settlement_from_emissions(integer) from public, anon, authenticated;
revoke execute on function public.sync_team_players(integer, jsonb) from public, anon, authenticated;
revoke execute on function public.trg_delete_premium_odds_on_fixture_finished() from public, anon, authenticated;
revoke execute on function public.trg_fixtures_provision_referee() from public, anon, authenticated;
revoke execute on function public.trg_lineups_sync_fixtures_formation() from public, anon, authenticated;
revoke execute on function public.upsert_ai_shadow_emissions(bigint, text, jsonb) from public, anon, authenticated;
revoke execute on function public.upsert_fixtures_batch(jsonb) from public, anon, authenticated;
revoke execute on function public.upsert_jsonb_rows(regclass, jsonb, text[]) from public, anon, authenticated;
revoke execute on function public.upsert_prediction_emissions_stats_v24(jsonb) from public, anon, authenticated;
revoke execute on function public.upsert_team_goal_split_columns(text, integer, integer, integer, text, integer) from public, anon, authenticated;

do $postcheck$
declare
  v_signatures constant text[] := array[
    'public.capture_emission_closing_lines_for_fixture(integer)',
    'public.finalize_shadow_run(bigint,boolean)',
    'public.fn_capture_feature_snapshots(interval)',
    'public.fn_rebuild_team_elo(numeric,numeric,numeric)',
    'public.fn_refresh_team_quality_stats()',
    'public.fn_refresh_team_xg_stats()',
    'public.fn_upsert_feature_snapshot(jsonb)',
    'public.ingest_premium_odds_payload(jsonb)',
    'public.prediction_emissions_insert_upsert_guard()',
    'public.rebuild_prediction_calibration_buckets_for_model_v2(text,integer,numeric,integer,integer,boolean,integer)',
    'public.rebuild_prediction_calibration_buckets_for_model(text,integer,numeric,integer)',
    'public.rebuild_prediction_calibration_buckets()',
    'public.recompute_player_aggregates_for_player_team(integer,integer,integer,integer)',
    'public.recompute_team_stats_for_team(integer,integer,integer)',
    'public.refresh_player_per90_stats()',
    'public.refresh_prediction_calibration_buckets()',
    'public.refresh_referee_statistics_key(integer,integer,integer)',
    'public.refresh_referee_team_statistics_key(integer,integer,integer,integer)',
    'public.refresh_standings_for_context(integer,integer,integer)',
    'public.settle_prediction_emissions_for_fixture(bigint)',
    'public.snapshot_production_emissions_for_run(bigint)',
    'public.start_shadow_run(integer,text,text,integer,timestamp with time zone)',
    'public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text)',
    'public.sync_fixture_formation(bigint,bigint)',
    'public.sync_lineups_for_fixture(bigint,jsonb)',
    'public.sync_prediction_ai_settlement_from_emissions(integer)',
    'public.sync_team_players(integer,jsonb)',
    'public.trg_delete_premium_odds_on_fixture_finished()',
    'public.trg_fixtures_provision_referee()',
    'public.trg_lineups_sync_fixtures_formation()',
    'public.upsert_ai_shadow_emissions(bigint,text,jsonb)',
    'public.upsert_fixtures_batch(jsonb)',
    'public.upsert_jsonb_rows(regclass,jsonb,text[])',
    'public.upsert_prediction_emissions_stats_v24(jsonb)',
    'public.upsert_team_goal_split_columns(text,integer,integer,integer,text,integer)'
  ];
  v_client_grants integer;
  v_service_grants integer;
  v_owner_grants integer;
  v_trigger_bindings integer;
begin
  select count(*)
  into v_client_grants
  from unnest(v_signatures) signature
  cross join unnest(array['public', 'anon', 'authenticated']) role_name
  where has_function_privilege(role_name, signature::regprocedure, 'EXECUTE');

  if v_client_grants <> 0 then
    raise exception 'mutable RPC ACL postcheck: % client EXECUTE grants remain', v_client_grants;
  end if;

  select count(*) filter (where has_function_privilege('service_role', signature::regprocedure, 'EXECUTE')),
         count(*) filter (where has_function_privilege('postgres', signature::regprocedure, 'EXECUTE'))
  into v_service_grants, v_owner_grants
  from unnest(v_signatures) signature;

  if v_service_grants <> cardinality(v_signatures) or v_owner_grants <> cardinality(v_signatures) then
    raise exception 'mutable RPC ACL postcheck: trusted grants changed (service %, owner %, expected %)',
      v_service_grants, v_owner_grants, cardinality(v_signatures);
  end if;

  select count(*)
  into v_trigger_bindings
  from pg_trigger t
  where not t.tgisinternal
    and t.tgfoid in (
      'public.prediction_emissions_insert_upsert_guard()'::regprocedure,
      'public.trg_delete_premium_odds_on_fixture_finished()'::regprocedure,
      'public.trg_fixtures_provision_referee()'::regprocedure,
      'public.trg_lineups_sync_fixtures_formation()'::regprocedure
    );

  if v_trigger_bindings <> 4 then
    raise exception 'mutable RPC ACL postcheck: expected 4 trigger bindings, found %', v_trigger_bindings;
  end if;
end;
$postcheck$;

commit;
