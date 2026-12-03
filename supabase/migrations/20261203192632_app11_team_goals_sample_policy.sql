-- APP-11 D-18 team-goal policy A.
-- The sample rule is evaluated from immutable snapshot schedule facts before
-- ranking; clients receive only classified rows plus population counts.
-- The private helper owns the calculation; the public wrapper only permits
-- published non-synthetic snapshots before delegating to that shared logic.
BEGIN;

-- The no-login function-owner role may inspect only published snapshot facts.
-- Its explicit policy includes synthetic rows for local contract tests; the
-- public wrapper still rejects synthetic snapshots before calling the helper.
GRANT USAGE ON SCHEMA app11_private TO winai_function_owner;
GRANT SELECT ON app11_private.statistics_snapshots, app11_private.fixture_facts
  TO winai_function_owner;
GRANT EXECUTE ON FUNCTION app11_private.normalize_search(text) TO winai_function_owner;

CREATE POLICY app11_snapshots_read_function_owner
  ON app11_private.statistics_snapshots FOR SELECT TO winai_function_owner
  USING (status IN ('published', 'retained'));
CREATE POLICY app11_fixture_facts_read_function_owner
  ON app11_private.fixture_facts FOR SELECT TO winai_function_owner
  USING (
    EXISTS (
      SELECT 1
      FROM app11_private.statistics_snapshots AS s
      WHERE s.snapshot_id = fixture_facts.snapshot_id
        AND s.status IN ('published', 'retained')
    )
  );

DROP FUNCTION IF EXISTS public.get_app11_team_goals_ranking(uuid, text, text, text);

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
      entry.value->>'team_name' AS team_name,
      entry.value->>'team_logo_url' AS team_logo_url
    FROM jsonb_array_elements(v_schedule->'teams') AS entry(value)
  ), aggregated AS (
    SELECT
      team_id,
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
      p.team_logo_url,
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
GRANT CREATE ON SCHEMA app11_private TO winai_function_owner;
ALTER FUNCTION app11_private.get_app11_team_goals_ranking_internal(uuid, text, text, text, text)
  OWNER TO winai_function_owner;
REVOKE CREATE ON SCHEMA app11_private FROM winai_function_owner;

SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_app11_team_goals_ranking(
  p_snapshot_id uuid,
  p_metric_id text,
  p_measure text DEFAULT 'total',
  p_direction text DEFAULT 'desc',
  p_venue text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $public$
BEGIN
  IF p_snapshot_id IS NULL
     OR p_metric_id IS NULL OR p_metric_id NOT IN ('team_goals_for', 'team_goals_against')
     OR p_measure IS NULL OR p_measure NOT IN ('total', 'per_match')
     OR p_direction IS NULL OR p_direction NOT IN ('asc', 'desc')
     OR p_venue IS NULL OR p_venue NOT IN ('all', 'home', 'away') THEN
    RAISE EXCEPTION 'APP11_INVALID_TEAM_GOALS_QUERY';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM app11_private.statistics_snapshots AS s
    WHERE s.snapshot_id = p_snapshot_id
      AND s.status IN ('published', 'retained')
      AND NOT s.is_synthetic
  ) THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_UNAVAILABLE';
  END IF;

  RETURN app11_private.get_app11_team_goals_ranking_internal(
    p_snapshot_id, p_metric_id, p_measure, p_direction, p_venue
  );
END;
$public$;

ALTER FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text, text)
  OWNER TO winai_function_owner;
REVOKE ALL ON FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text, text)
  TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text, text) IS
  'Ranks team goals from immutable APP-11 snapshot facts. Per-match rows are classified against the verified season schedule before ranking; totals never use the per-match threshold.';

RESET ROLE;
COMMIT;
