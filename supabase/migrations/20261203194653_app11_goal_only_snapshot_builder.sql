-- APP-11's first production builder is deliberately limited to validated
-- team-goal facts. Player Goals stay uncertified until their expected
-- appearance population and own-goal semantics have independent evidence.
BEGIN;

-- Keep scope creation and locking inside a narrowly scoped privileged helper.
-- The full builder remains SECURITY INVOKER and runs as service_role.
CREATE OR REPLACE FUNCTION app11_private.lock_team_goal_snapshot_scope(
  p_league_id bigint,
  p_season_id bigint
)
RETURNS TABLE (
  current_generation bigint,
  current_snapshot_id uuid,
  current_fingerprint text,
  current_metric_contract_version text,
  current_sample_policy_version text,
  current_eligibility_policy_version text
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
  v_current_generation bigint;
  v_current_snapshot_id uuid;
  v_current_fingerprint text;
  v_current_metric_version text;
  v_current_sample_version text;
  v_current_eligibility_version text;
BEGIN
  IF p_league_id IS NULL OR p_season_id IS NULL OR p_league_id <= 0 OR p_season_id <= 0 THEN
    RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_SCOPE';
  END IF;

  INSERT INTO app11_private.snapshot_scopes (league_id, season_id)
  VALUES (p_league_id, p_season_id)
  ON CONFLICT (league_id, season_id) DO NOTHING;

  SELECT sc.current_generation, sc.current_snapshot_id,
         s.source_manifest->>'source_fingerprint',
         s.metric_contract_version, s.sample_policy_version,
         s.eligibility_policy_version
    INTO v_current_generation, v_current_snapshot_id, v_current_fingerprint,
         v_current_metric_version, v_current_sample_version,
         v_current_eligibility_version
  FROM app11_private.snapshot_scopes AS sc
  LEFT JOIN app11_private.statistics_snapshots AS s
    ON s.snapshot_id = sc.current_snapshot_id
  WHERE sc.league_id = p_league_id AND sc.season_id = p_season_id
  FOR UPDATE OF sc;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_SCOPE_LOCK_FAILED';
  END IF;

  RETURN QUERY SELECT v_current_generation, v_current_snapshot_id,
      v_current_fingerprint, v_current_metric_version, v_current_sample_version,
      v_current_eligibility_version;
END;
$function$;

ALTER FUNCTION app11_private.lock_team_goal_snapshot_scope(bigint, bigint)
  OWNER TO postgres;
REVOKE ALL ON FUNCTION app11_private.lock_team_goal_snapshot_scope(bigint, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION app11_private.lock_team_goal_snapshot_scope(bigint, bigint)
  TO service_role;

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
    p_league_id::text || '/' || p_season_id::text || '|'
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
    'source_manifest_version', 'app11-goals-source-v1',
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
      'teams', v_teams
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

COMMIT;
