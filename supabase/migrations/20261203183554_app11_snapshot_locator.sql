-- APP-11 current-snapshot locator.
-- Read-only public RPC. The private schema remains unexposed and no scope grants are widened.
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_app11_current_snapshot(
  p_league_id bigint,
  p_season_id bigint
)
RETURNS TABLE (
  snapshot_id uuid,
  league_id bigint,
  season_id bigint,
  generation bigint,
  metric_contract_version text,
  sample_policy_version text,
  eligibility_policy_version text,
  metric_availability jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
  SELECT
    s.snapshot_id,
    s.league_id,
    s.season_id,
    s.generation,
    s.metric_contract_version,
    s.sample_policy_version,
    s.eligibility_policy_version,
    (
      SELECT jsonb_object_agg(
        metric.metric_id,
        CASE
          WHEN s.contract_manifest ? 'metric_availability'
            AND jsonb_typeof(s.contract_manifest->'metric_availability') IS DISTINCT FROM 'object'
          THEN jsonb_build_object(
            'status', '__invalid__',
            'certification', '__invalid__',
            'reason', 'invalid_metric_availability_contract'
          )
          WHEN manifest_metric.value IS NULL THEN jsonb_build_object(
            'status', 'uncertified',
            'certification', 'uncertified',
            'reason', 'metric_certification_missing'
          )
          WHEN jsonb_typeof(manifest_metric.value) = 'object'
            AND manifest_metric.value->>'status' IN ('uncertified', 'ready', 'partial', 'unavailable')
            AND manifest_metric.value->>'certification' IN ('certified', 'uncertified')
            AND (
              manifest_metric.value->>'status' <> 'ready'
              OR manifest_metric.value->>'certification' = 'certified'
            )
            AND (
              manifest_metric.value->>'status' <> 'uncertified'
              OR manifest_metric.value->>'certification' = 'uncertified'
            )
            AND (
              NOT (manifest_metric.value ? 'reason')
              OR jsonb_typeof(manifest_metric.value->'reason') IN ('string', 'null')
            )
          THEN jsonb_build_object(
            'status', manifest_metric.value->'status',
            'certification', manifest_metric.value->'certification',
            'reason', manifest_metric.value->'reason'
          )
          ELSE jsonb_build_object(
            'status', '__invalid__',
            'certification', '__invalid__',
            'reason', 'invalid_metric_availability_contract'
          )
        END
      )
      FROM (VALUES
        ('team_goals_for'),
        ('team_goals_against'),
        ('player_goals')
      ) AS metric(metric_id)
      CROSS JOIN LATERAL (
        SELECT s.contract_manifest #> ARRAY['metric_availability', metric.metric_id] AS value
      ) AS manifest_metric
    ) AS metric_availability
  FROM app11_private.statistics_snapshots AS s
  WHERE p_league_id > 0
    AND p_season_id > 0
    AND s.league_id = p_league_id
    AND s.season_id = p_season_id
    AND s.status = 'published'
    AND NOT s.is_synthetic;
$function$;

REVOKE ALL ON FUNCTION public.get_app11_current_snapshot(bigint, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app11_current_snapshot(bigint, bigint)
  TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.get_app11_current_snapshot(bigint, bigint) IS
  'Returns the non-synthetic published APP-11 snapshot descriptor for one league and season. Does not mutate snapshot state.';

RESET ROLE;
