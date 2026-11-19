BEGIN;
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies=off;
CREATE FUNCTION public.app18_lane_acquire_v2(p_lane text,p_token text,p_ttl integer DEFAULT 180)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE ok boolean;
BEGIN
 IF p_lane NOT IN ('fast20','deep60') OR p_token IS NULL
    OR p_token !~ '^[A-Za-z0-9_-]{1,128}$' OR p_ttl NOT BETWEEN 90 AND 300 THEN
   RAISE EXCEPTION 'APP18 lane lease: invalid parameters';
 END IF;
 INSERT INTO app18.live_lane_lease(lane,run_token,expires_at)
 VALUES(p_lane,p_token,clock_timestamp()+make_interval(secs=>p_ttl))
 ON CONFLICT(lane) DO UPDATE SET run_token=excluded.run_token,
   started_at=clock_timestamp(),expires_at=excluded.expires_at
 WHERE app18.live_lane_lease.expires_at < clock_timestamp()
 RETURNING true INTO ok;
 RETURN COALESCE(ok,false);
END;
$fn$;
CREATE FUNCTION public.app18_lane_release_v2(p_lane text,p_token text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE ok boolean;
BEGIN
 DELETE FROM app18.live_lane_lease WHERE lane=p_lane AND run_token=p_token RETURNING true INTO ok;
 RETURN COALESCE(ok,false);
END;
$fn$;
CREATE FUNCTION public.app18_live_core_events_v2(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE
 v_f jsonb;p_id integer;v_obs timestamptz;v_n integer;v_fixture_updates integer:=0;
 v_added integer:=0;v_explicit_removed integer:=0;v_confirmed_removed integer:=0;
 v_goal_count integer;v_missing integer:=0;v_mark_count integer:=0;
BEGIN
 v_f:=p_payload->'fixture';
 IF jsonb_typeof(v_f)<>'object' OR COALESCE(v_f->>'id','') !~ '^[1-9][0-9]{0,8}$'
    OR jsonb_typeof(v_f->'raw'->'events')<>'array'
    OR jsonb_typeof(p_payload->'events')<>'array'
    OR jsonb_array_length(v_f->'raw'->'events')<>jsonb_array_length(p_payload->'events')
    OR COALESCE(v_f->>'score_home','') !~ '^[0-9]{1,3}$'
    OR COALESCE(v_f->>'score_away','') !~ '^[0-9]{1,3}$'
    OR COALESCE(v_f->>'status','')='' THEN
   RAISE EXCEPTION 'APP18 fast20 incomplete/invalid core or event block';
 END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_payload->'events') ev(value)
    WHERE COALESCE(ev.value->>'id','') !~ '^[1-9][0-9]{0,18}$'
    OR COALESCE(ev.value->>'type','') !~ '^[1-9][0-9]{0,7}$') THEN
   RAISE EXCEPTION 'APP18 fast20 invalid event IDs/types';
 END IF;
 p_id:=(v_f->>'id')::integer;
 IF jsonb_typeof(p_payload->'_app18_observed_at')<>'string' THEN
   RAISE EXCEPTION 'APP18 fast20: observation missing'; END IF;
 v_obs:=(p_payload->>'_app18_observed_at')::timestamptz;
 IF v_obs IS NULL OR v_obs>clock_timestamp()+interval '2 minutes'
   OR v_obs<clock_timestamp()-interval '10 minutes' THEN
   RAISE EXCEPTION 'APP18 fast20: observation expired/future'; END IF;
 PERFORM pg_advisory_xact_lock(199412,p_id);
 IF NOT EXISTS(SELECT 1 FROM public.fixtures WHERE id=p_id) THEN
   RETURN jsonb_build_object('fixture_id',p_id,'skipped','unknown_fixture'); END IF;
 IF EXISTS(SELECT 1 FROM public.processed_fixtures WHERE fixture_id=p_id
     AND status IN ('complete','closed_partial')) THEN
   RETURN jsonb_build_object('fixture_id',p_id,'skipped','already_consolidated'); END IF;
 INSERT INTO app18.live_source_watermark(fixture_id,observed_at)
 VALUES(p_id,v_obs) ON CONFLICT(fixture_id) DO UPDATE
 SET observed_at=excluded.observed_at,accepted_at=clock_timestamp()
 WHERE excluded.observed_at>app18.live_source_watermark.observed_at;
 GET DIAGNOSTICS v_n=ROW_COUNT;
 IF v_n=0 THEN RETURN jsonb_build_object('fixture_id',p_id,'skipped','old_or_duplicate'); END IF;
 UPDATE public.fixtures f SET
   status=v_f->>'status',score_home=(v_f->>'score_home')::integer,
   score_away=(v_f->>'score_away')::integer,
   ht_home=COALESCE((v_f->>'ht_home')::integer,f.ht_home),
   ht_away=COALESCE((v_f->>'ht_away')::integer,f.ht_away),
   live_minute=COALESCE((v_f->>'live_minute')::integer,f.live_minute),
   live_extra_minute=CASE WHEN v_f ? 'live_extra_minute' THEN
          (v_f->>'live_extra_minute')::integer ELSE f.live_extra_minute END,
   live_period_id=COALESCE((v_f->>'live_period_id')::bigint,f.live_period_id),
   live_updated_at=clock_timestamp()
 WHERE f.id=p_id AND
  (f.status,f.score_home,f.score_away,f.ht_home,f.ht_away,f.live_minute,
   f.live_extra_minute,f.live_period_id) IS DISTINCT FROM
  (v_f->>'status',(v_f->>'score_home')::integer,(v_f->>'score_away')::integer,
   COALESCE((v_f->>'ht_home')::integer,f.ht_home),COALESCE((v_f->>'ht_away')::integer,f.ht_away),
   COALESCE((v_f->>'live_minute')::integer,f.live_minute),
   CASE WHEN v_f ? 'live_extra_minute' THEN (v_f->>'live_extra_minute')::integer ELSE f.live_extra_minute END,
   COALESCE((v_f->>'live_period_id')::bigint,f.live_period_id));
 GET DIAGNOSTICS v_fixture_updates=ROW_COUNT;
 WITH src AS (
   SELECT * FROM jsonb_to_recordset(p_payload->'events') AS z(
      id bigint,type integer,player_id bigint,related_player_id bigint,
      info text,minute integer,extra_minute integer,participant_id bigint,raw_event jsonb)
 ), eligible AS (
   SELECT s.id,p_id::bigint fixture_id,s.type,
      CASE WHEN pl.id IS NOT NULL THEN s.player_id ELSE NULL END player_id,
      CASE WHEN pl2.id IS NOT NULL THEN s.related_player_id ELSE NULL END related_player_id,
      s.info,s.minute,s.extra_minute,
      CASE WHEN t.id IS NOT NULL THEN s.participant_id ELSE NULL END participant_id,
      s.raw_event
   FROM src s JOIN public.type ty ON ty.id=s.type
   LEFT JOIN public.players pl ON pl.id=s.player_id
   LEFT JOIN public.players pl2 ON pl2.id=s.related_player_id
   LEFT JOIN public.teams t ON t.id=s.participant_id
   WHERE COALESCE(lower(s.raw_event->>'rescinded'),'false') NOT IN ('true','1','yes')
 ), w AS (
   INSERT INTO public.events AS e
    (id,fixture_id,type,player_id,related_player_id,info,minute,extra_minute,participant_id,raw_event)
   SELECT id,fixture_id,type,player_id,related_player_id,info,minute,extra_minute,participant_id,raw_event
   FROM eligible WHERE true
   ON CONFLICT(id) DO UPDATE SET
      type=excluded.type,
      player_id=COALESCE(excluded.player_id,e.player_id),
      related_player_id=COALESCE(excluded.related_player_id,e.related_player_id),
      info=excluded.info,minute=excluded.minute,extra_minute=excluded.extra_minute,
      participant_id=COALESCE(excluded.participant_id,e.participant_id),raw_event=excluded.raw_event
   WHERE e.fixture_id=excluded.fixture_id AND
    (e.type,e.player_id,e.related_player_id,e.info,e.minute,e.extra_minute,e.participant_id,e.raw_event)
    IS DISTINCT FROM
    (excluded.type,COALESCE(excluded.player_id,e.player_id),
      COALESCE(excluded.related_player_id,e.related_player_id),excluded.info,excluded.minute,
      excluded.extra_minute,COALESCE(excluded.participant_id,e.participant_id),excluded.raw_event)
   RETURNING e.id
 ) SELECT count(*) INTO v_added FROM w;
 WITH rescinded AS (
   SELECT DISTINCT (j.value->>'id')::bigint id
   FROM jsonb_array_elements(v_f->'raw'->'events') j(value)
   WHERE COALESCE(j.value->>'id','')~'^[1-9][0-9]{0,18}$'
     AND lower(COALESCE(j.value->>'rescinded','false')) IN ('true','1','yes')
 ) DELETE FROM public.events ev USING rescinded r
 WHERE ev.fixture_id=p_id AND ev.id=r.id AND ev.raw_event IS NOT NULL;
 GET DIAGNOSTICS v_explicit_removed=ROW_COUNT;
 DELETE FROM app18.live_missing_goals g WHERE g.fixture_id=p_id AND EXISTS(
   SELECT 1 FROM jsonb_array_elements(v_f->'raw'->'events') j(value)
   WHERE j.value->>'id'=g.event_id::text);
 SELECT count(*) INTO v_goal_count
 FROM jsonb_array_elements(v_f->'raw'->'events') j(value)
 WHERE j.value->>'type_id' IN ('14','15','16')
   AND lower(COALESCE(j.value->>'rescinded','false')) NOT IN ('true','1','yes');
 IF v_goal_count=(v_f->>'score_home')::integer+(v_f->>'score_away')::integer THEN
   WITH missing AS (
     SELECT e.id FROM public.events e
     WHERE e.fixture_id=p_id AND e.type IN (14,15,16) AND e.raw_event IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_f->'raw'->'events') j(value)
                       WHERE j.value->>'id'=e.id::text)
   ) INSERT INTO app18.live_missing_goals(fixture_id,event_id,first_observed_at)
   SELECT p_id,m.id,v_obs FROM missing m
   ON CONFLICT(fixture_id,event_id) DO NOTHING;
   GET DIAGNOSTICS v_mark_count=ROW_COUNT;
   WITH eligible AS (
     SELECT g.event_id FROM app18.live_missing_goals g
     JOIN public.events e ON e.fixture_id=g.fixture_id AND e.id=g.event_id
     WHERE g.fixture_id=p_id AND g.first_observed_at <= v_obs - interval '5 seconds'
       AND e.type IN (14,15,16) AND e.raw_event IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_f->'raw'->'events') j(value)
                       WHERE j.value->>'id'=g.event_id::text)
   ), erased AS (
     DELETE FROM public.events e USING eligible x
     WHERE e.fixture_id=p_id AND e.id=x.event_id RETURNING e.id
   ) SELECT count(*) INTO v_confirmed_removed FROM erased;
   DELETE FROM app18.live_missing_goals g WHERE g.fixture_id=p_id
     AND NOT EXISTS(SELECT 1 FROM public.events e WHERE e.fixture_id=p_id AND e.id=g.event_id);
 ELSE
   DELETE FROM app18.live_missing_goals WHERE fixture_id=p_id;
 END IF;
 RETURN jsonb_build_object('fixture_id',p_id,'app18_fast20',true,
   'core_updated',v_fixture_updates,'events_upserted',v_added,
   'explicit_removed',v_explicit_removed,'missing_goal_marked',v_mark_count,
   'confirmed_missing_goal_removed',v_confirmed_removed,'observed_at',v_obs);
END;
$fn$;
REVOKE ALL ON FUNCTION public.app18_lane_acquire_v2(text,text,integer),
 public.app18_lane_release_v2(text,text),public.app18_live_core_events_v2(jsonb)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app18_lane_acquire_v2(text,text,integer),
 public.app18_lane_release_v2(text,text),public.app18_live_core_events_v2(jsonb) TO postgres;
COMMIT;
