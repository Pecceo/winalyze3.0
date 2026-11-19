BEGIN;
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies=off;
CREATE FUNCTION public.app18_live_deep_only_v2(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE
 v_f jsonb; v_id integer;v_obs timestamptz;v_accept integer;
 v_live public.fixtures%ROWTYPE;v_current_events jsonb;v_raw jsonb;v_safe_fixture jsonb;
 v_deep jsonb;v_result jsonb;
BEGIN
 v_f:=p_payload->'fixture';
 IF jsonb_typeof(v_f)<>'object' OR COALESCE(v_f->>'id','') !~ '^[1-9][0-9]{0,8}$'
    OR jsonb_typeof(v_f->'raw')<>'object'
    OR jsonb_typeof(p_payload->'lineups')<>'array'
    OR jsonb_typeof(p_payload->'player_stats')<>'array' THEN
   RAISE EXCEPTION 'APP18 deep60 invalid or incomplete payload'; END IF;
 v_id:=(v_f->>'id')::integer;
 IF jsonb_typeof(p_payload->'_app18_observed_at')<>'string' THEN
   RAISE EXCEPTION 'APP18 deep60 observation missing'; END IF;
 v_obs:=(p_payload->>'_app18_observed_at')::timestamptz;
 IF v_obs IS NULL OR v_obs>clock_timestamp()+interval '2 minutes'
    OR v_obs<clock_timestamp()-interval '10 minutes' THEN
   RAISE EXCEPTION 'APP18 deep60 invalid observation'; END IF;
 PERFORM pg_advisory_xact_lock(199412,v_id);
 SELECT * INTO v_live FROM public.fixtures WHERE id=v_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('fixture_id',v_id,'skipped','unknown_fixture'); END IF;
 IF EXISTS(SELECT 1 FROM public.processed_fixtures WHERE fixture_id=v_id AND status IN('complete','closed_partial')) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','already_consolidated'); END IF;
 INSERT INTO app18.live_deep_watermark(fixture_id,observed_at) VALUES(v_id,v_obs)
 ON CONFLICT(fixture_id) DO UPDATE SET observed_at=excluded.observed_at,accepted_at=clock_timestamp()
 WHERE excluded.observed_at>app18.live_deep_watermark.observed_at;
 GET DIAGNOSTICS v_accept=ROW_COUNT;
 IF v_accept=0 THEN RETURN jsonb_build_object('fixture_id',v_id,'skipped','old_or_duplicate_deep'); END IF;
 SELECT COALESCE(jsonb_agg(e.raw_event ORDER BY e.id) FILTER (WHERE e.raw_event IS NOT NULL),'[]'::jsonb)
 INTO v_current_events FROM public.events e WHERE e.fixture_id=v_id;
 v_raw := COALESCE(v_live.live_payload,'{}'::jsonb)
     || jsonb_build_object('events',v_current_events);
 IF jsonb_typeof(v_f->'raw'->'lineups')='array' THEN
   v_raw := v_raw || jsonb_build_object('lineups',v_f->'raw'->'lineups'); END IF;
 IF jsonb_typeof(v_f->'raw'->'statistics')='array' THEN
   v_raw := v_raw || jsonb_build_object('statistics',v_f->'raw'->'statistics'); END IF;
 IF jsonb_typeof(v_f->'raw'->'sidelined')='array' THEN
   v_raw := v_raw || jsonb_build_object('sidelined',v_f->'raw'->'sidelined'); END IF;
 v_safe_fixture:=jsonb_build_object(
   'id',v_id,'status',v_live.status,'score_home',v_live.score_home,
   'score_away',v_live.score_away,'ht_home',v_live.ht_home,'ht_away',v_live.ht_away,
   'live_minute',v_live.live_minute,'live_extra_minute',v_live.live_extra_minute,
   'live_period_id',v_live.live_period_id,'raw',v_raw);
 v_deep:=p_payload || jsonb_build_object('fixture',v_safe_fixture,'events','[]'::jsonb);
 v_result:=public.winalyze_sync_live_fixture_v1(v_deep);
 RETURN COALESCE(v_result,'{}'::jsonb)||jsonb_build_object('app18_deep60',true,'observed_at',v_obs);
END;
$fn$;
REVOKE ALL ON FUNCTION public.app18_live_deep_only_v2(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app18_live_deep_only_v2(jsonb) TO postgres;
COMMIT;
