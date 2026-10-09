
SET LOCAL ROLE winai_function_owner;
CREATE FUNCTION public.ingest_premium_odds_logged_candidate(p_payload jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
 v_started_at timestamptz := clock_timestamp();
 v_completed_at timestamptz;
 v_rows integer;
 v_payload_rows integer;
 v_array jsonb;
BEGIN
 v_rows := public.ingest_premium_odds_payload_v2_candidate(p_payload);
 v_array := CASE
   WHEN jsonb_typeof(p_payload)='object' AND p_payload ? 'data'
     THEN coalesce(p_payload->'data', '[]'::jsonb)
   WHEN jsonb_typeof(p_payload)='array'
     THEN p_payload
   ELSE '[]'::jsonb
 END;
 v_payload_rows := jsonb_array_length(v_array);
 v_completed_at := clock_timestamp();
 INSERT INTO shadow.odds_ingest_runs
   (started_at_utc,completed_at_utc,duration_ms,payload_rows,affected_rows)
 VALUES
   (v_started_at,v_completed_at,round(extract(epoch from v_completed_at-v_started_at)::numeric*1000,3),v_payload_rows,v_rows);
 RETURN v_rows;
END;
$function$;
REVOKE ALL ON FUNCTION public.ingest_premium_odds_logged_candidate(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_premium_odds_logged_candidate(jsonb) TO service_role;
COMMENT ON FUNCTION public.ingest_premium_odds_logged_candidate(jsonb)
IS 'B7D6 staged wrapper: real DB changes only, atomic event queue and one successful-ingest log row';
RESET ROLE;
