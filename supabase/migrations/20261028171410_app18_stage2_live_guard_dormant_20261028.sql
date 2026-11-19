BEGIN;
CREATE TABLE app18.live_source_watermark (
 fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
 observed_at timestamptz NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE app18.live_source_watermark ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.live_source_watermark FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app18 TO winai_function_owner;
GRANT SELECT,INSERT,UPDATE ON app18.live_source_watermark TO winai_function_owner;
CREATE POLICY app18_live_source_writer ON app18.live_source_watermark FOR ALL
 TO winai_function_owner USING (true) WITH CHECK (true);
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies = off;
CREATE FUNCTION public.winalyze_sync_live_guarded_v1(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE
 v_id integer; v_t timestamptz; v_result jsonb; v_prev jsonb; v_cur jsonb;
 v_accepted integer; v_removed integer := 0; v_removed_absent integer := 0;
 v_goals integer; v_home integer; v_away integer;
BEGIN
 IF jsonb_typeof(p_payload->'fixture')<>'object'
   OR coalesce(p_payload->'fixture'->>'id','') !~ '^[1-9][0-9]{0,9}$'
 THEN RAISE EXCEPTION 'APP18 Live: invalid fixture'; END IF;
 v_id := (p_payload->'fixture'->>'id')::integer;
 IF jsonb_typeof(p_payload->'_app18_observed_at') <> 'string'
 THEN RAISE EXCEPTION 'APP18 Live: missing observed_at'; END IF;
 v_t := (p_payload->>'_app18_observed_at')::timestamptz;
 IF v_t IS NULL OR v_t > clock_timestamp()+interval '2 minutes'
   OR v_t < clock_timestamp()-interval '10 minutes'
 THEN RAISE EXCEPTION 'APP18 Live: observation out of bounds'; END IF;
 PERFORM pg_advisory_xact_lock(199412,v_id);
 IF NOT EXISTS(SELECT 1 FROM public.fixtures WHERE id=v_id) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unknown_fixture');
 END IF;
 IF EXISTS(SELECT 1 FROM public.processed_fixtures WHERE fixture_id=v_id
    AND status IN ('complete','closed_partial')) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','already_consolidated');
 END IF;
 INSERT INTO app18.live_source_watermark(fixture_id,observed_at)
 VALUES(v_id,v_t) ON CONFLICT(fixture_id) DO UPDATE
 SET observed_at=excluded.observed_at,accepted_at=clock_timestamp()
 WHERE excluded.observed_at>app18.live_source_watermark.observed_at;
 GET DIAGNOSTICS v_accepted=ROW_COUNT;
 IF v_accepted=0 THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','older_or_duplicate_capture');
 END IF;
 SELECT live_payload INTO v_prev FROM public.fixtures WHERE id=v_id FOR UPDATE;
 v_result:=public.winalyze_sync_live_fixture_v1(p_payload);
 v_cur:=p_payload->'fixture'->'raw';
 IF jsonb_typeof(v_cur->'events')='array' THEN
   WITH rescinded AS (
     SELECT DISTINCT (e.value->>'id')::bigint AS id
     FROM jsonb_array_elements(v_cur->'events') e(value)
     WHERE coalesce(e.value->>'id','') ~ '^[1-9][0-9]+$'
       AND lower(coalesce(e.value->>'rescinded','false')) IN ('true','1','yes')
   )
   DELETE FROM public.events ev USING rescinded r
   WHERE ev.fixture_id=v_id AND ev.id=r.id AND ev.raw_event IS NOT NULL;
   GET DIAGNOSTICS v_removed=ROW_COUNT;
 END IF;
 IF jsonb_typeof(v_prev->'events')='array'
   AND jsonb_typeof(v_cur->'events')='array'
   AND coalesce(p_payload->'fixture'->>'score_home','') ~ '^[0-9]+$'
   AND coalesce(p_payload->'fixture'->>'score_away','') ~ '^[0-9]+$' THEN
   v_home:=(p_payload->'fixture'->>'score_home')::integer;
   v_away:=(p_payload->'fixture'->>'score_away')::integer;
   SELECT count(*)::integer INTO v_goals
   FROM jsonb_array_elements(v_cur->'events') e(value)
   WHERE e.value->>'type_id' IN ('14','15','16')
     AND lower(coalesce(e.value->>'rescinded','false')) NOT IN ('true','1','yes');
   IF v_goals=v_home+v_away THEN
     WITH previous_ids AS (
        SELECT (e.value->>'id')::bigint id
        FROM jsonb_array_elements(v_prev->'events') e(value)
        WHERE coalesce(e.value->>'id','') ~ '^[1-9][0-9]+$'
     ), current_ids AS (
        SELECT (e.value->>'id')::bigint id
        FROM jsonb_array_elements(v_cur->'events') e(value)
        WHERE coalesce(e.value->>'id','') ~ '^[1-9][0-9]+$'
     )
     DELETE FROM public.events ev WHERE ev.fixture_id=v_id
       AND ev.raw_event IS NOT NULL AND ev.type IN (14,15,16)
       AND NOT EXISTS(SELECT 1 FROM previous_ids p WHERE p.id=ev.id)
       AND NOT EXISTS(SELECT 1 FROM current_ids c WHERE c.id=ev.id);
     GET DIAGNOSTICS v_removed_absent=ROW_COUNT;
   END IF;
 END IF;
 RETURN coalesce(v_result,'{}'::jsonb)||jsonb_build_object(
  'app18_observed_at',v_t,'app18_explicit_event_removals',v_removed,
  'app18_confirmed_absent_goal_removals',v_removed_absent);
END;
$fn$;
REVOKE ALL ON FUNCTION public.winalyze_sync_live_guarded_v1(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.winalyze_sync_live_guarded_v1(jsonb) TO postgres;
COMMIT;
