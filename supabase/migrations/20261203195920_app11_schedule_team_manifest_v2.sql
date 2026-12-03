-- APP-11 forward fix: schedule teams are only IDs/names; logos come from fixture facts.

CREATE OR REPLACE FUNCTION app11_private.build_team_goal_snapshot(
  p_league_id bigint,
  p_season_id bigint
)
RETURNS TABLE (
  snapshot_id uuid,
  generation bigint,
  published boolean,
  source_fingerprint text,
  scheduled_fixture_count bigint,
  completed_fixture_count bigint,
  team_count bigint
)
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
  v_snapshot_id uuid;
  v_generation bigint;
  v_current_generation bigint;
  v_current_snapshot_id uuid;
  v_current_fingerprint text;
  v_current_metric_version text;
  v_current_sample_version text;
  v_current_eligibility_version text;
  v_snapshot_status text;
  v_capture jsonb;
  v_fixture_facts jsonb;
  v_teams jsonb;
  v_schedule_teams jsonb;
  v_standings jsonb;
  v_source_fingerprint text;
  v_key_hash text;
  v_build_key uuid;
  v_contract_manifest jsonb;
  v_source_manifest jsonb;
  v_fixture_count bigint;
  v_completed_fixture_count bigint;
  v_team_count bigint;
  v_published boolean;
BEGIN
  IF p_league_id IS NULL OR p_season_id IS NULL OR p_league_id <= 0 OR p_season_id <= 0 THEN
    RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_SCOPE';
  END IF;

  -- Serialize builds for this scope before reading source rows. Failed
  -- builds roll this scope row back with the surrounding statement.
  SELECT l.current_generation, l.current_snapshot_id, l.current_fingerprint,
         l.current_metric_contract_version, l.current_sample_policy_version,
         l.current_eligibility_policy_version
    INTO v_current_generation, v_current_snapshot_id, v_current_fingerprint,
         v_current_metric_version, v_current_sample_version,
         v_current_eligibility_version
  FROM app11_private.lock_team_goal_snapshot_scope(p_league_id, p_season_id) AS l;

  WITH registry AS (
    SELECT lt.team_id::bigint AS team_id,
           coalesce(max(t.name), '') AS team_name,
           max(nullif(btrim(t.logo), '')) AS team_logo_url,
           count(*)::bigint AS registration_count
    FROM public.league_teams lt
    LEFT JOIN public.teams t ON t.id = lt.team_id
    WHERE lt.league_id = p_league_id AND lt.season_id = p_season_id
    GROUP BY lt.team_id
  ), scope_fixtures AS (
    SELECT f.id
    FROM public.fixtures f
    WHERE f.league_id = p_league_id AND f.season_id = p_season_id
  ), marker_rows AS (
    SELECT pf.fixture_id::bigint AS fixture_id,
           count(*)::bigint AS marker_count,
           bool_and(pf.status = 'complete') AS complete,
           bool_and(coalesce(pf.has_match_statistics, false)) AS has_match_statistics
    FROM public.processed_fixtures pf
    JOIN scope_fixtures sf ON sf.id = pf.fixture_id
    GROUP BY pf.fixture_id
  ), statistics_rows AS (
    SELECT ms.fixture_id::bigint AS fixture_id,
           count(*)::bigint AS statistics_count
    FROM public.match_statistics ms
    JOIN scope_fixtures sf ON sf.id = ms.fixture_id
    GROUP BY ms.fixture_id
  ), fixtures AS (
    SELECT f.id::bigint AS fixture_id,
           f.date AS match_at,
           f.status,
           f.stage_id::text AS stage_id,
           f.home_team_id::bigint AS home_team_id,
           coalesce(home_team.name, '') AS home_team_name,
           nullif(btrim(home_team.logo), '') AS home_team_logo_url,
           f.away_team_id::bigint AS away_team_id,
           coalesce(away_team.name, '') AS away_team_name,
           nullif(btrim(away_team.logo), '') AS away_team_logo_url,
           f.score_home AS home_goals,
           f.score_away AS away_goals,
           coalesce(m.marker_count, 0)::bigint AS marker_count,
           coalesce(m.complete, false) AS marker_complete,
           coalesce(m.has_match_statistics, false) AS marker_has_match_statistics,
           coalesce(ms.statistics_count, 0)::bigint AS statistics_count
    FROM public.fixtures f
    LEFT JOIN public.teams home_team ON home_team.id = f.home_team_id
    LEFT JOIN public.teams away_team ON away_team.id = f.away_team_id
    LEFT JOIN marker_rows m ON m.fixture_id = f.id
    LEFT JOIN statistics_rows ms ON ms.fixture_id = f.id
    WHERE f.league_id = p_league_id AND f.season_id = p_season_id
  ), standings_by_team AS (
    SELECT s.team_id::bigint AS team_id,
           count(*)::bigint AS row_count,
           min(s.played)::bigint AS played,
           min(s.goals_for)::bigint AS goals_for,
           min(s.goals_against)::bigint AS goals_against,
           count(DISTINCT s.stage_id)::bigint AS stage_count,
           min(s.stage_id)::bigint AS stage_id,
           count(DISTINCT s.group_id)::bigint AS group_count,
           count(*) FILTER (WHERE s.group_id IS NULL)::bigint AS null_group_count
    FROM public.standings s
    WHERE s.league_id = p_league_id AND s.season_id = p_season_id
    GROUP BY s.team_id
  ), team_appearances AS (
    SELECT side.team_id,
           count(*) FILTER (WHERE f.status = 'FT')::bigint AS played,
           coalesce(sum(side.goals_for) FILTER (WHERE f.status = 'FT'), 0)::bigint AS goals_for,
           coalesce(sum(side.goals_against) FILTER (WHERE f.status = 'FT'), 0)::bigint AS goals_against
    FROM fixtures f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.home_goals, f.away_goals),
      (f.away_team_id, f.away_goals, f.home_goals)
    ) AS side(team_id, goals_for, goals_against)
    GROUP BY side.team_id
  ), fixture_summary AS (
    SELECT count(*)::bigint AS fixture_count,
           count(*) FILTER (WHERE f.status = 'FT')::bigint AS completed_count,
           count(*) FILTER (WHERE f.status IS NULL OR f.status NOT IN ('FT', 'NS'))::bigint AS unsupported_status_count,
           count(*) FILTER (WHERE f.status = 'FT' AND (
             f.home_goals IS NULL OR f.away_goals IS NULL
             OR f.marker_count <> 1
             OR f.marker_complete IS DISTINCT FROM true
             OR f.marker_has_match_statistics IS DISTINCT FROM true
             OR f.statistics_count <> 1
           ))::bigint AS invalid_final_count,
           count(*) FILTER (WHERE f.status = 'NS' AND (
             f.home_goals IS NOT NULL OR f.away_goals IS NOT NULL
           ))::bigint AS invalid_scheduled_count,
           count(*) FILTER (WHERE f.home_team_id = f.away_team_id)::bigint AS invalid_participant_count,
           count(*) FILTER (WHERE f.home_team_name = '' OR f.away_team_name = '')::bigint AS missing_team_name_count,
           count(*) FILTER (WHERE f.stage_id IS NULL)::bigint AS missing_stage_count,
           count(DISTINCT f.stage_id)::bigint AS stage_count,
           min(f.stage_id) AS stage_id,
           (SELECT coalesce(array_agg(DISTINCT side.team_id ORDER BY side.team_id), ARRAY[]::bigint[])
            FROM fixtures scoped_fixture
            CROSS JOIN LATERAL (VALUES
              (scoped_fixture.home_team_id), (scoped_fixture.away_team_id)
            ) AS side(team_id)) AS team_ids,
           (SELECT coalesce(jsonb_agg(jsonb_build_object(
              'fixture_id', scoped_fixture.fixture_id,
              'match_at', scoped_fixture.match_at,
              'finalized', scoped_fixture.status = 'FT',
              'stage_id', scoped_fixture.stage_id,
              'phase_metadata_verified', scoped_fixture.stage_id IS NOT NULL,
              'home_team_id', scoped_fixture.home_team_id,
              'home_team_name', scoped_fixture.home_team_name,
              'home_team_logo_url', scoped_fixture.home_team_logo_url,
              'away_team_id', scoped_fixture.away_team_id,
              'away_team_name', scoped_fixture.away_team_name,
              'away_team_logo_url', scoped_fixture.away_team_logo_url,
              'goal_metric_eligibility', 'eligible',
              'team_goal_source', CASE WHEN scoped_fixture.status = 'FT' THEN 'played_score' ELSE 'missing' END,
              'home_goals', CASE WHEN scoped_fixture.status = 'FT' THEN scoped_fixture.home_goals ELSE NULL END,
              'away_goals', CASE WHEN scoped_fixture.status = 'FT' THEN scoped_fixture.away_goals ELSE NULL END,
              'player_goal_coverage_basis', 'unknown',
              'player_goal_observations_expected', NULL,
              'player_goal_observations_observed', 0
            ) ORDER BY scoped_fixture.fixture_id), '[]'::jsonb)
            FROM fixtures scoped_fixture) AS fixture_facts
    FROM fixtures f
  ), registry_summary AS (
    SELECT count(*)::bigint AS team_count,
           coalesce(array_agg(r.team_id ORDER BY r.team_id), ARRAY[]::bigint[]) AS team_ids,
           coalesce(bool_and(r.registration_count = 1 AND btrim(r.team_name) <> ''), false) AS valid,
           coalesce(jsonb_agg(jsonb_build_object(
             'team_id', r.team_id,
             'team_name', r.team_name,
             'team_logo_url', r.team_logo_url
           ) ORDER BY r.team_id), '[]'::jsonb) AS teams
    FROM registry r
  ), standings_summary AS (
    SELECT count(*)::bigint AS team_count,
           coalesce(sum(s.row_count), 0)::bigint AS row_count,
           coalesce(array_agg(s.team_id ORDER BY s.team_id), ARRAY[]::bigint[]) AS team_ids,
           coalesce(bool_and(s.row_count = 1 AND s.played IS NOT NULL
             AND s.goals_for IS NOT NULL AND s.goals_against IS NOT NULL), false) AS valid_rows,
           coalesce(bool_and(s.stage_count = 1), false) AS single_stage,
           min(s.stage_id) AS stage_id,
           coalesce(bool_and(
             (s.group_count = 0 AND s.null_group_count = s.row_count)
             OR (s.group_count = 1 AND s.null_group_count = 0)
           ), false) AS group_metadata_valid,
           coalesce(jsonb_agg(jsonb_build_object(
             'team_id', s.team_id,
             'played', s.played,
             'goals_for', s.goals_for,
             'goals_against', s.goals_against,
             'stage_id', s.stage_id,
             'group_count', s.group_count,
             'null_group_count', s.null_group_count
           ) ORDER BY s.team_id), '[]'::jsonb) AS standings
    FROM standings_by_team s
  ), reconciliation AS (
    SELECT count(*) FILTER (WHERE
      s.team_id IS NULL OR a.team_id IS NULL OR s.row_count <> 1
      OR s.played IS DISTINCT FROM coalesce(a.played, 0)
      OR s.goals_for IS DISTINCT FROM coalesce(a.goals_for, 0)
      OR s.goals_against IS DISTINCT FROM coalesce(a.goals_against, 0)
    )::bigint AS mismatch_count
    FROM registry r
    LEFT JOIN standings_by_team s ON s.team_id = r.team_id
    LEFT JOIN team_appearances a ON a.team_id = r.team_id
  )
  SELECT jsonb_build_object(
    'fixture_count', fs.fixture_count,
    'completed_count', fs.completed_count,
    'unsupported_status_count', fs.unsupported_status_count,
    'invalid_final_count', fs.invalid_final_count,
    'invalid_scheduled_count', fs.invalid_scheduled_count,
    'invalid_participant_count', fs.invalid_participant_count,
    'missing_team_name_count', fs.missing_team_name_count,
    'missing_stage_count', fs.missing_stage_count,
    'fixture_stage_count', fs.stage_count,
    'fixture_stage_id', fs.stage_id,
    'fixture_team_ids', to_jsonb(fs.team_ids),
    'fixture_facts', fs.fixture_facts,
    'registry_team_count', rs.team_count,
    'registry_team_ids', to_jsonb(rs.team_ids),
    'registry_valid', rs.valid,
    'teams', rs.teams,
    'standings_team_count', ss.team_count,
    'standings_row_count', ss.row_count,
    'standings_team_ids', to_jsonb(ss.team_ids),
    'standings_valid_rows', ss.valid_rows,
    'standings_single_stage', ss.single_stage,
    'standings_stage_id', ss.stage_id,
    'group_metadata_valid', ss.group_metadata_valid,
    'standings', ss.standings,
    'reconciliation_mismatch_count', rec.mismatch_count
  ) INTO v_capture
  FROM fixture_summary fs
  CROSS JOIN registry_summary rs
  CROSS JOIN standings_summary ss
  CROSS JOIN reconciliation rec;

  v_fixture_count := coalesce((v_capture->>'fixture_count')::bigint, 0);
  v_completed_fixture_count := coalesce((v_capture->>'completed_count')::bigint, 0);
  v_team_count := coalesce((v_capture->>'registry_team_count')::bigint, 0);
  v_fixture_facts := v_capture->'fixture_facts';
  v_teams := v_capture->'teams';
  v_schedule_teams := (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'team_id', entry.value->'team_id',
      'team_name', entry.value->'team_name'
    ) ORDER BY (entry.value->>'team_id')::bigint), '[]'::jsonb)
    FROM jsonb_array_elements(v_teams) AS entry(value)
  );
  v_standings := v_capture->'standings';

  IF v_fixture_count < 1 OR v_team_count < 2 OR v_completed_fixture_count < 1 THEN
    RAISE EXCEPTION 'APP11_TEAM_GOAL_SOURCE_NOT_READY';
  END IF;
  IF (v_capture->>'unsupported_status_count')::bigint <> 0 THEN
    RAISE EXCEPTION 'APP11_UNSUPPORTED_FIXTURE_STATUS';
  END IF;
  IF (v_capture->>'invalid_final_count')::bigint <> 0 THEN
    RAISE EXCEPTION 'APP11_UNVALIDATED_FINAL_FIXTURE';
  END IF;
  IF (v_capture->>'invalid_scheduled_count')::bigint <> 0 THEN
    RAISE EXCEPTION 'APP11_INVALID_SCHEDULED_FIXTURE';
  END IF;
  IF (v_capture->>'invalid_participant_count')::bigint <> 0
     OR (v_capture->>'missing_team_name_count')::bigint <> 0
     OR (v_capture->>'missing_stage_count')::bigint <> 0
     OR (v_capture->>'fixture_stage_count')::bigint <> 1
     OR (v_capture->>'standings_single_stage') IS DISTINCT FROM 'true'
     OR v_capture->>'fixture_stage_id' IS DISTINCT FROM v_capture->>'standings_stage_id'
     OR (v_capture->>'group_metadata_valid') IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'APP11_PHASE_METADATA_UNVERIFIED';
  END IF;
  IF (v_capture->>'registry_valid') IS DISTINCT FROM 'true'
     OR (v_capture->>'standings_valid_rows') IS DISTINCT FROM 'true'
     OR (v_capture->>'registry_team_count')::bigint <> (v_capture->>'standings_team_count')::bigint
     OR (v_capture->>'standings_row_count')::bigint <> (v_capture->>'standings_team_count')::bigint
     OR v_capture->'registry_team_ids' IS DISTINCT FROM v_capture->'fixture_team_ids'
     OR v_capture->'registry_team_ids' IS DISTINCT FROM v_capture->'standings_team_ids'
     OR (v_capture->>'reconciliation_mismatch_count')::bigint <> 0 THEN
    RAISE EXCEPTION 'APP11_TEAM_POPULATION_OR_STANDINGS_MISMATCH';
  END IF;

  v_source_fingerprint := pg_catalog.md5(
    'app11-goals-source-v2/' || p_league_id::text || '/' || p_season_id::text || '|'
      || v_fixture_facts::text || '|' || v_teams::text || '|' || v_standings::text
  );
  v_contract_manifest := jsonb_build_object(
    'metric_availability', jsonb_build_object(
      'team_goals_for', jsonb_build_object(
        'status', 'ready', 'certification', 'certified', 'reason', NULL
      ),
      'team_goals_against', jsonb_build_object(
        'status', 'ready', 'certification', 'certified', 'reason', NULL
      ),
      'player_goals', jsonb_build_object(
        'status', 'uncertified', 'certification', 'uncertified',
        'reason', 'player_appearance_population_and_goal_semantics_not_certified'
      )
    ),
    'sample_policy', jsonb_build_object(
      'team_goals', jsonb_build_object(
        'per_match', jsonb_build_object(
          'version', 'team-goals-per-match-min3-pct20-v1',
          'minimum_observations', 3,
          'progress_coefficient_numerator', 1,
          'progress_coefficient_denominator', 5
        )
      )
    )
  );
  v_source_manifest := jsonb_build_object(
    'source_manifest_version', 'app11-goals-source-v2',
    'source_fingerprint', v_source_fingerprint,
    'source_tables', jsonb_build_array(
      'public.fixtures', 'public.processed_fixtures', 'public.match_statistics',
      'public.league_teams', 'public.teams', 'public.standings'
    ),
    'team_goal_certification', jsonb_build_object(
      'status', 'internal',
      'basis', 'fixture_scores_processed_marker_schedule_and_standings_reconciliation',
      'validated_fixture_count', v_completed_fixture_count,
      'team_count', v_team_count,
      'single_stage', true,
      'group_metadata_verified', true
    ),
    'team_goal_schedule', jsonb_build_object(
      'verified', true,
      'team_population_verified', true,
      'scheduled_eligible_fixtures', v_fixture_count,
      'completed_eligible_fixtures', v_completed_fixture_count,
      'team_count', v_team_count,
      'teams', v_schedule_teams
    ),
    'fixture_validation', jsonb_build_object(
      'fixture_count', v_fixture_count,
      'completed_count', v_completed_fixture_count,
      'unsupported_status_count', 0,
      'invalid_final_count', 0,
      'invalid_scheduled_count', 0,
      'processed_final_markers_verified', true,
      'match_statistics_rows_verified', true
    ),
    'standings_reconciliation', jsonb_build_object(
      'team_count', v_team_count,
      'mismatch_count', 0,
      'status', 'exact'
    )
  );

  IF v_current_fingerprint = v_source_fingerprint
     AND v_current_metric_version = 'goals-v1'
     AND v_current_sample_version = 'team-goals-per-match-min3-pct20-v1'
     AND v_current_eligibility_version = 'team-goals-ft-complete-v1' THEN
    RETURN QUERY SELECT v_current_snapshot_id, v_current_generation, false,
      v_source_fingerprint, v_fixture_count, v_completed_fixture_count, v_team_count;
    RETURN;
  END IF;

  v_key_hash := pg_catalog.md5(
    'app11-team-goals-v1/' || p_league_id::text || '/' || p_season_id::text || '/'
      || v_source_fingerprint || '/' || coalesce(v_current_generation, 0)::text
  );
  v_build_key := (
    substring(v_key_hash, 1, 8) || '-' || substring(v_key_hash, 9, 4) || '-'
      || substring(v_key_hash, 13, 4) || '-' || substring(v_key_hash, 17, 4) || '-'
      || substring(v_key_hash, 21, 12)
  )::uuid;

  SELECT b.snapshot_id, b.generation INTO v_snapshot_id, v_generation
  FROM app11_private.begin_snapshot(
    p_league_id,
    p_season_id,
    v_build_key,
    'goals-v1',
    'team-goals-per-match-min3-pct20-v1',
    'team-goals-ft-complete-v1',
    v_contract_manifest,
    v_source_manifest,
    false
  ) AS b;

  SELECT s.status INTO v_snapshot_status
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = v_snapshot_id;
  IF v_snapshot_status IN ('published', 'retained') THEN
    RETURN QUERY SELECT v_snapshot_id, v_generation, false,
      v_source_fingerprint, v_fixture_count, v_completed_fixture_count, v_team_count;
    RETURN;
  END IF;
  IF v_snapshot_status IS DISTINCT FROM 'building' THEN
    RAISE EXCEPTION 'APP11_EXISTING_SNAPSHOT_BUILD_NOT_RESUMABLE';
  END IF;

  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, match_at, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, home_team_logo_url,
    away_team_id, away_team_name, away_team_logo_url,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  )
  SELECT v_snapshot_id, facts.fixture_id, facts.match_at, facts.finalized,
         facts.stage_id, facts.phase_metadata_verified,
         facts.home_team_id, facts.home_team_name, facts.home_team_logo_url,
         facts.away_team_id, facts.away_team_name, facts.away_team_logo_url,
         facts.goal_metric_eligibility, facts.team_goal_source, facts.home_goals, facts.away_goals,
         facts.player_goal_coverage_basis, facts.player_goal_observations_expected,
         facts.player_goal_observations_observed
  FROM jsonb_to_recordset(v_fixture_facts) AS facts(
    fixture_id bigint,
    match_at timestamptz,
    finalized boolean,
    stage_id text,
    phase_metadata_verified boolean,
    home_team_id bigint,
    home_team_name text,
    home_team_logo_url text,
    away_team_id bigint,
    away_team_name text,
    away_team_logo_url text,
    goal_metric_eligibility text,
    team_goal_source text,
    home_goals integer,
    away_goals integer,
    player_goal_coverage_basis text,
    player_goal_observations_expected integer,
    player_goal_observations_observed integer
  );

  v_published := app11_private.publish_snapshot(v_snapshot_id);
  IF NOT v_published THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_PUBLICATION_SUPERSEDED';
  END IF;

  RETURN QUERY SELECT v_snapshot_id, v_generation, true,
    v_source_fingerprint, v_fixture_count, v_completed_fixture_count, v_team_count;
END;
$function$;


REVOKE ALL ON FUNCTION app11_private.build_team_goal_snapshot(bigint, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION app11_private.build_team_goal_snapshot(bigint, bigint)
  TO service_role;
GRANT CREATE ON SCHEMA app11_private TO winai_function_owner;
SET LOCAL ROLE winai_function_owner;
CREATE OR REPLACE FUNCTION app11_private.get_app11_team_goals_ranking_internal(
  p_snapshot_id uuid,
  p_metric_id text,
  p_measure text,
  p_direction text,
  p_venue text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
  v_schedule jsonb;
  v_team_policy jsonb;
  v_sample_policy_version text;
  v_minimum_observations integer := 3;
  v_progress_numerator integer := 1;
  v_progress_denominator integer := 5;
  v_scheduled_eligible_fixtures bigint;
  v_completed_eligible_fixtures bigint;
  v_expected_team_count bigint;
  v_actual_scheduled_eligible_fixtures bigint;
  v_actual_completed_eligible_fixtures bigint;
  v_actual_team_count bigint;
  v_unverified_eligibility boolean;
  v_has_missing_observations boolean;
  v_comparable boolean;
  v_availability text;
  v_result jsonb;
BEGIN
  IF p_snapshot_id IS NULL
     OR p_metric_id IS NULL OR p_metric_id NOT IN ('team_goals_for', 'team_goals_against')
     OR p_measure IS NULL OR p_measure NOT IN ('total', 'per_match')
     OR p_direction IS NULL OR p_direction NOT IN ('asc', 'desc')
     OR p_venue IS NULL OR p_venue NOT IN ('all', 'home', 'away') THEN
    RAISE EXCEPTION 'APP11_INVALID_TEAM_GOALS_QUERY';
  END IF;

  SELECT s.* INTO v_snapshot
  FROM app11_private.statistics_snapshots AS s
  WHERE s.snapshot_id = p_snapshot_id
    AND s.status IN ('published', 'retained');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_UNAVAILABLE';
  END IF;
  IF v_snapshot.metric_contract_version <> 'goals-v1' THEN
    RAISE EXCEPTION 'APP11_METRIC_CONTRACT_VERSION_UNSUPPORTED';
  END IF;

  v_sample_policy_version := v_snapshot.sample_policy_version;
  IF p_measure = 'per_match' THEN
    v_team_policy := v_snapshot.contract_manifest #> '{sample_policy,team_goals,per_match}';
    IF v_sample_policy_version <> 'team-goals-per-match-min3-pct20-v1'
       OR jsonb_typeof(v_team_policy) IS DISTINCT FROM 'object'
       OR v_team_policy->>'version' IS DISTINCT FROM 'team-goals-per-match-min3-pct20-v1'
       OR jsonb_typeof(v_team_policy->'minimum_observations') IS DISTINCT FROM 'number'
       OR v_team_policy->>'minimum_observations' !~ '^3$'
       OR jsonb_typeof(v_team_policy->'progress_coefficient_numerator') IS DISTINCT FROM 'number'
       OR v_team_policy->>'progress_coefficient_numerator' !~ '^1$'
       OR jsonb_typeof(v_team_policy->'progress_coefficient_denominator') IS DISTINCT FROM 'number'
       OR v_team_policy->>'progress_coefficient_denominator' !~ '^5$' THEN
      RAISE EXCEPTION 'APP11_SAMPLE_POLICY_VERSION_UNSUPPORTED';
    END IF;
    v_minimum_observations := 3;
    v_progress_numerator := 1;
    v_progress_denominator := 5;
  END IF;

  IF v_snapshot.phase_coverage = 'unknown' THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'phase_metadata_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  v_schedule := v_snapshot.source_manifest->'team_goal_schedule';
  IF jsonb_typeof(v_schedule) IS DISTINCT FROM 'object'
     OR v_schedule->>'verified' IS DISTINCT FROM 'true'
     OR v_schedule->>'team_population_verified' IS DISTINCT FROM 'true'
     OR jsonb_typeof(v_schedule->'scheduled_eligible_fixtures') IS DISTINCT FROM 'number'
     OR coalesce(v_schedule->>'scheduled_eligible_fixtures' ~ '^[1-9][0-9]{0,17}$', false) IS NOT TRUE
     OR jsonb_typeof(v_schedule->'completed_eligible_fixtures') IS DISTINCT FROM 'number'
     OR coalesce(v_schedule->>'completed_eligible_fixtures' ~ '^(0|[1-9][0-9]{0,17})$', false) IS NOT TRUE
     OR jsonb_typeof(v_schedule->'team_count') IS DISTINCT FROM 'number'
     OR coalesce(v_schedule->>'team_count' ~ '^[1-9][0-9]{0,17}$', false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'schedule_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  v_scheduled_eligible_fixtures := (v_schedule->>'scheduled_eligible_fixtures')::bigint;
  v_completed_eligible_fixtures := (v_schedule->>'completed_eligible_fixtures')::bigint;
  v_expected_team_count := (v_schedule->>'team_count')::bigint;
  IF v_scheduled_eligible_fixtures < 1
     OR v_completed_eligible_fixtures > v_scheduled_eligible_fixtures
     OR v_expected_team_count < 1 THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'schedule_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  IF jsonb_typeof(v_schedule->'teams') IS DISTINCT FROM 'array' THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'team_population_unverified',
      'items', '[]'::jsonb
    );
  END IF;
  IF jsonb_array_length(v_schedule->'teams') <> v_expected_team_count
     OR EXISTS (
       SELECT 1
       FROM jsonb_array_elements(v_schedule->'teams') AS entry(value)
       WHERE jsonb_typeof(entry.value) IS DISTINCT FROM 'object'
          OR CASE WHEN jsonb_typeof(entry.value) = 'object'
             THEN (SELECT count(*) FROM jsonb_object_keys(entry.value)) <> 2
             ELSE false
          END
          OR (
            jsonb_typeof(entry.value->'team_id') IS DISTINCT FROM 'number'
            AND jsonb_typeof(entry.value->'team_id') IS DISTINCT FROM 'string'
          )
          OR jsonb_typeof(entry.value->'team_name') IS DISTINCT FROM 'string'
          OR coalesce(entry.value->>'team_id' ~ '^[1-9][0-9]{0,17}$', false) IS NOT TRUE
          OR btrim(coalesce(entry.value->>'team_name', '')) = ''
     )
     OR (
       SELECT count(DISTINCT entry.value->>'team_id')
       FROM jsonb_array_elements(v_schedule->'teams') AS entry(value)
     ) <> v_expected_team_count THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'team_population_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  SELECT
    count(*) FILTER (WHERE f.goal_metric_eligibility = 'eligible'),
    count(*) FILTER (WHERE f.goal_metric_eligibility = 'eligible' AND f.finalized),
    coalesce(bool_or(f.goal_metric_eligibility = 'unverified'), false)
  INTO v_actual_scheduled_eligible_fixtures,
       v_actual_completed_eligible_fixtures,
       v_unverified_eligibility
  FROM app11_private.fixture_facts AS f
  WHERE f.snapshot_id = p_snapshot_id;

  SELECT count(DISTINCT team.team_id)
  INTO v_actual_team_count
  FROM app11_private.fixture_facts AS f
  CROSS JOIN LATERAL (VALUES (f.home_team_id), (f.away_team_id)) AS team(team_id)
  WHERE f.snapshot_id = p_snapshot_id
    AND f.goal_metric_eligibility = 'eligible';

  IF v_unverified_eligibility
     OR v_actual_scheduled_eligible_fixtures <> v_scheduled_eligible_fixtures
     OR v_actual_completed_eligible_fixtures <> v_completed_eligible_fixtures
     OR v_actual_team_count > v_expected_team_count
     OR EXISTS (
       SELECT 1
       FROM app11_private.fixture_facts AS f
       CROSS JOIN LATERAL (VALUES (f.home_team_id), (f.away_team_id)) AS team(team_id)
       WHERE f.snapshot_id = p_snapshot_id
         AND f.goal_metric_eligibility = 'eligible'
         AND NOT EXISTS (
           SELECT 1
           FROM jsonb_array_elements(v_schedule->'teams') AS entry(value)
           WHERE entry.value->>'team_id' = team.team_id::text
         )
     ) THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', false,
      'reason', 'schedule_snapshot_mismatch',
      'items', '[]'::jsonb
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM app11_private.fixture_facts AS f
    WHERE f.snapshot_id = p_snapshot_id
      AND f.goal_metric_eligibility = 'eligible'
      AND f.team_goal_source = 'administrative_only'
  ) THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'unavailable',
      'schedule_verified', true,
      'reason', 'administrative_goal_source_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  SELECT coalesce(bool_or(
    f.finalized
    AND f.goal_metric_eligibility = 'eligible'
    AND (
      f.team_goal_source <> 'played_score'
      OR f.home_goals IS NULL
      OR f.away_goals IS NULL
    )
  ), false)
  INTO v_has_missing_observations
  FROM app11_private.fixture_facts AS f
  WHERE f.snapshot_id = p_snapshot_id;

  v_comparable := p_measure = 'per_match' OR NOT v_has_missing_observations;
  v_availability := CASE WHEN v_has_missing_observations THEN 'partial' ELSE 'ready' END;

  WITH full_schedule AS MATERIALIZED (
    SELECT f.*, team.team_id, team.team_name, team.is_home,
      CASE WHEN team.is_home THEN f.home_goals ELSE f.away_goals END AS goals_for,
      CASE WHEN team.is_home THEN f.away_goals ELSE f.home_goals END AS goals_against
    FROM app11_private.fixture_facts AS f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.home_team_name, true),
      (f.away_team_id, f.away_team_name, false)
    ) AS team(team_id, team_name, is_home)
    WHERE f.snapshot_id = p_snapshot_id
      AND f.goal_metric_eligibility = 'eligible'
  ), population AS (
    SELECT (entry.value->>'team_id')::bigint AS team_id,
      entry.value->>'team_name' AS team_name
    FROM jsonb_array_elements(v_schedule->'teams') AS entry(value)
  ), aggregated AS (
    SELECT
      team_id,
      max(nullif(btrim(CASE WHEN is_home THEN home_team_logo_url ELSE away_team_logo_url END), '')) AS team_logo_url,
      count(*) FILTER (
        WHERE p_venue = 'all'
          OR (p_venue = 'home' AND is_home)
          OR (p_venue = 'away' AND NOT is_home)
      ) AS expected_fixtures,
      count(*) FILTER (
        WHERE finalized
          AND (p_venue = 'all'
            OR (p_venue = 'home' AND is_home)
            OR (p_venue = 'away' AND NOT is_home))
      ) AS eligible_fixtures,
      count(*) FILTER (
        WHERE finalized AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
          AND (p_venue = 'all'
            OR (p_venue = 'home' AND is_home)
            OR (p_venue = 'away' AND NOT is_home))
      ) AS observed_fixtures,
      sum(goals_for) FILTER (
        WHERE finalized AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
          AND (p_venue = 'all'
            OR (p_venue = 'home' AND is_home)
            OR (p_venue = 'away' AND NOT is_home))
      ) AS total_goals_for,
      sum(goals_against) FILTER (
        WHERE finalized AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
          AND (p_venue = 'all'
            OR (p_venue = 'home' AND is_home)
            OR (p_venue = 'away' AND NOT is_home))
      ) AS total_goals_against
    FROM full_schedule
    GROUP BY team_id
  ), team_samples AS (
    SELECT
      p.team_id,
      p.team_name,
      a.team_logo_url,
      coalesce(a.expected_fixtures, 0)::bigint AS expected_fixtures,
      coalesce(a.eligible_fixtures, 0)::bigint AS eligible_fixtures,
      coalesce(a.observed_fixtures, 0)::bigint AS observed_fixtures,
      coalesce(a.total_goals_for, 0)::bigint AS total_goals_for,
      coalesce(a.total_goals_against, 0)::bigint AS total_goals_against,
      CASE WHEN p_measure = 'per_match' AND coalesce(a.expected_fixtures, 0) > 0 THEN
        greatest(
          v_minimum_observations::numeric,
          ceil(
            coalesce(a.expected_fixtures, 0)::numeric
            * v_completed_eligible_fixtures::numeric
            * v_progress_numerator::numeric
            / (v_scheduled_eligible_fixtures::numeric * v_progress_denominator::numeric)
          )
        )::bigint
        ELSE NULL::bigint
      END AS required_fixtures
    FROM population AS p
    LEFT JOIN aggregated AS a USING (team_id)
  ), judged AS (
    SELECT s.*,
      (s.expected_fixtures > 0 AND s.observed_fixtures > 0) AS has_observation,
      (p_measure = 'total' OR s.observed_fixtures >= s.required_fixtures) AS sample_sufficient,
      (v_comparable
        AND s.expected_fixtures > 0
        AND s.observed_fixtures > 0
        AND (p_measure = 'total' OR s.observed_fixtures >= s.required_fixtures)) AS classified,
      CASE WHEN p_metric_id = 'team_goals_for' THEN s.total_goals_for::numeric
        ELSE s.total_goals_against::numeric END AS numerator
    FROM team_samples AS s
  ), valued AS (
    SELECT j.*,
      CASE WHEN p_measure = 'total' THEN j.numerator
        ELSE j.numerator / nullif(j.observed_fixtures, 0) END AS canonical_value
    FROM judged AS j
    WHERE j.has_observation AND j.sample_sufficient
  ), ranked AS (
    SELECT v.*, CASE WHEN v_comparable THEN rank() OVER (
        ORDER BY
          CASE WHEN p_direction = 'desc' THEN v.canonical_value END DESC,
          CASE WHEN p_direction = 'asc' THEN v.canonical_value END ASC
      )::integer ELSE NULL::integer END AS global_rank
    FROM valued AS v
  ), counts AS (
    SELECT
      count(*) FILTER (WHERE classified)::bigint AS classified_count,
      count(*) FILTER (
        WHERE p_measure = 'per_match'
          AND has_observation
          AND observed_fixtures < required_fixtures
      )::bigint AS insufficient_sample_count,
      count(*) FILTER (WHERE NOT classified AND NOT (
        p_measure = 'per_match'
        AND has_observation
        AND observed_fixtures < required_fixtures
      ))::bigint AS unavailable_count,
      count(*) FILTER (WHERE has_observation AND sample_sufficient)::bigint AS visible_value_count
    FROM judged
  )
  SELECT jsonb_build_object(
    'snapshot_id', p_snapshot_id,
    'availability', v_availability,
    'reason', CASE
      WHEN v_availability = 'partial' AND p_measure = 'total' THEN 'team_goal_coverage_incomplete'
      WHEN v_availability = 'partial' THEN 'team_goal_coverage_partial'
      ELSE NULL
    END,
    'comparable', v_comparable,
    'metric_id', p_metric_id,
    'measure', p_measure,
    'direction', p_direction,
    'venue', p_venue,
    'sample_policy_version', v_sample_policy_version,
    'schedule_verified', true,
    'completed_eligible_fixtures', v_completed_eligible_fixtures,
    'scheduled_eligible_fixtures', v_scheduled_eligible_fixtures,
    'population_count', v_expected_team_count,
    'visible_value_count', c.visible_value_count,
    'classified_count', c.classified_count,
    'insufficient_sample_count', c.insufficient_sample_count,
    'unavailable_count', c.unavailable_count,
    'items', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'team_id', r.team_id,
        'team_name', r.team_name,
        'team_logo_url', r.team_logo_url,
        'total_goals_for', r.total_goals_for,
        'total_goals_against', r.total_goals_against,
        'expected_fixtures', r.expected_fixtures,
        'eligible_fixtures', r.eligible_fixtures,
        'observed_fixtures', r.observed_fixtures,
        'required_fixtures', r.required_fixtures,
        'sample_class', CASE WHEN r.classified THEN 'classified' ELSE 'provisional' END,
        'value', r.canonical_value,
        'rank', r.global_rank
      ) ORDER BY
        CASE WHEN p_direction = 'desc' THEN r.canonical_value END DESC,
        CASE WHEN p_direction = 'asc' THEN r.canonical_value END ASC,
        app11_private.normalize_search(r.team_name) COLLATE "C",
        r.team_id)
      FROM ranked AS r
    ), '[]'::jsonb)
  ) INTO v_result
  FROM counts AS c;

  RETURN v_result;
END;
$function$;


REVOKE ALL ON FUNCTION app11_private.get_app11_team_goals_ranking_internal(uuid, text, text, text, text)
  FROM PUBLIC, anon, authenticated, service_role;
ALTER FUNCTION app11_private.get_app11_team_goals_ranking_internal(uuid, text, text, text, text)
  OWNER TO winai_function_owner;
RESET ROLE;
REVOKE CREATE ON SCHEMA app11_private FROM winai_function_owner;

