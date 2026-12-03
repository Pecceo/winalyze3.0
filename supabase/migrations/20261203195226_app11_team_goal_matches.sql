BEGIN;

SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_app11_team_goal_matches(
  p_snapshot_id uuid,
  p_metric_id text,
  p_venue text,
  p_team_id bigint,
  p_offset integer DEFAULT 0,
  p_page_size integer DEFAULT 10
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
  v_metric_availability jsonb;
  v_total bigint;
  v_items jsonb;
  v_page_size integer;
BEGIN
  IF p_snapshot_id IS NULL
     OR p_metric_id IS NULL OR p_metric_id NOT IN ('team_goals_for', 'team_goals_against')
     OR p_venue IS NULL OR p_venue NOT IN ('all', 'home', 'away')
     OR p_team_id IS NULL OR p_team_id <= 0
     OR p_offset IS NULL OR p_offset < 0
     OR p_page_size IS NULL OR p_page_size < 1 OR p_page_size > 50 THEN
    RAISE EXCEPTION 'APP11_INVALID_TEAM_GOAL_MATCHES_QUERY';
  END IF;

  SELECT s.* INTO v_snapshot
  FROM app11_private.statistics_snapshots AS s
  WHERE s.snapshot_id = p_snapshot_id
    AND s.status IN ('published', 'retained')
    AND NOT s.is_synthetic;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_UNAVAILABLE';
  END IF;
  IF v_snapshot.metric_contract_version <> 'goals-v1' THEN
    RAISE EXCEPTION 'APP11_METRIC_CONTRACT_VERSION_UNSUPPORTED';
  END IF;

  v_metric_availability := v_snapshot.contract_manifest #> ARRAY['metric_availability', p_metric_id];
  IF jsonb_typeof(v_metric_availability) IS DISTINCT FROM 'object'
     OR v_metric_availability->>'certification' IS DISTINCT FROM 'certified'
     OR coalesce(v_metric_availability->>'status' IN ('ready', 'partial'), false) IS NOT TRUE THEN
    RAISE EXCEPTION 'APP11_METRIC_UNAVAILABLE';
  END IF;

  v_page_size := p_page_size;

  WITH selected AS MATERIALIZED (
    SELECT f.fixture_id,
           f.match_at,
           team.is_home,
           team.opponent_id,
           team.opponent_name,
           team.opponent_logo_url,
           f.home_team_id,
           f.home_team_name,
           f.home_team_logo_url,
           f.away_team_id,
           f.away_team_name,
           f.away_team_logo_url,
           f.home_goals,
           f.away_goals,
           CASE WHEN team.is_home THEN f.home_goals ELSE f.away_goals END AS team_goals_for,
           CASE WHEN team.is_home THEN f.away_goals ELSE f.home_goals END AS team_goals_against
    FROM app11_private.fixture_facts AS f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.away_team_id, f.away_team_name, f.away_team_logo_url, true),
      (f.away_team_id, f.home_team_id, f.home_team_name, f.home_team_logo_url, false)
    ) AS team(team_id, opponent_id, opponent_name, opponent_logo_url, is_home)
    WHERE f.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND f.team_goal_source = 'played_score'
      AND f.home_goals IS NOT NULL AND f.away_goals IS NOT NULL
      AND team.team_id = p_team_id
      AND (p_venue = 'all' OR (p_venue = 'home' AND team.is_home)
        OR (p_venue = 'away' AND NOT team.is_home))
  )
  SELECT count(*)::bigint INTO v_total FROM selected;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'APP11_TEAM_GOAL_PARTICIPANT_UNAVAILABLE';
  END IF;

  WITH selected AS MATERIALIZED (
    SELECT f.fixture_id,
           f.match_at,
           team.is_home,
           team.opponent_id,
           team.opponent_name,
           team.opponent_logo_url,
           f.home_team_id,
           f.home_team_name,
           f.home_team_logo_url,
           f.away_team_id,
           f.away_team_name,
           f.away_team_logo_url,
           f.home_goals,
           f.away_goals,
           CASE WHEN team.is_home THEN f.home_goals ELSE f.away_goals END AS team_goals_for,
           CASE WHEN team.is_home THEN f.away_goals ELSE f.home_goals END AS team_goals_against
    FROM app11_private.fixture_facts AS f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.away_team_id, f.away_team_name, f.away_team_logo_url, true),
      (f.away_team_id, f.home_team_id, f.home_team_name, f.home_team_logo_url, false)
    ) AS team(team_id, opponent_id, opponent_name, opponent_logo_url, is_home)
    WHERE f.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND f.team_goal_source = 'played_score'
      AND f.home_goals IS NOT NULL AND f.away_goals IS NOT NULL
      AND team.team_id = p_team_id
      AND (p_venue = 'all' OR (p_venue = 'home' AND team.is_home)
        OR (p_venue = 'away' AND NOT team.is_home))
  ), page AS (
    SELECT * FROM selected
    ORDER BY match_at DESC NULLS LAST, fixture_id DESC
    OFFSET p_offset LIMIT v_page_size
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'fixture_id', fixture_id,
    'match_at', match_at,
    'is_home', is_home,
    'opponent_id', opponent_id,
    'opponent_name', opponent_name,
    'opponent_logo_url', opponent_logo_url,
    'home_team_id', home_team_id,
    'home_team_name', home_team_name,
    'home_team_logo_url', home_team_logo_url,
    'away_team_id', away_team_id,
    'away_team_name', away_team_name,
    'away_team_logo_url', away_team_logo_url,
    'home_goals', home_goals,
    'away_goals', away_goals,
    'team_goals_for', team_goals_for,
    'team_goals_against', team_goals_against,
    'metric_value', CASE WHEN p_metric_id = 'team_goals_for'
      THEN team_goals_for ELSE team_goals_against END
  ) ORDER BY match_at DESC NULLS LAST, fixture_id DESC)
    FILTER (WHERE fixture_id IS NOT NULL), '[]'::jsonb)
  INTO v_items
  FROM page;

  RETURN jsonb_build_object(
    'snapshot_id', p_snapshot_id,
    'metric_id', p_metric_id,
    'venue', p_venue,
    'team_id', p_team_id,
    'total_matches', v_total,
    'offset', p_offset,
    'page_size', v_page_size,
    'has_more', p_offset::bigint + jsonb_array_length(v_items) < v_total,
    'next_offset', CASE WHEN p_offset::bigint + jsonb_array_length(v_items) < v_total
      THEN p_offset + jsonb_array_length(v_items) ELSE NULL END,
    'items', v_items
  );
END;
$function$;

ALTER FUNCTION public.get_app11_team_goal_matches(uuid, text, text, bigint, integer, integer)
  OWNER TO winai_function_owner;
REVOKE ALL ON FUNCTION public.get_app11_team_goal_matches(uuid, text, text, bigint, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app11_team_goal_matches(uuid, text, text, bigint, integer, integer)
  TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.get_app11_team_goal_matches(uuid, text, text, bigint, integer, integer) IS
  'Returns paged match-score details from one immutable, published APP-11 team-goals snapshot.';

RESET ROLE;
COMMIT;
