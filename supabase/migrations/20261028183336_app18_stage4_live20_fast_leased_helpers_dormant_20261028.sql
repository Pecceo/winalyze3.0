BEGIN;
CREATE TABLE app18.live_fast_reconcile (
 fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
 last_full_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE app18.live_poll_lease (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 run_token text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL
);
ALTER TABLE app18.live_fast_reconcile ENABLE ROW LEVEL SECURITY;
ALTER TABLE app18.live_poll_lease ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.live_fast_reconcile,app18.live_poll_lease FROM PUBLIC,anon,authenticated;
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies=off;
CREATE FUNCTION public.app18_live_poll_acquire_v1(p_token text,p_ttl_seconds integer DEFAULT 180)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE v_ok boolean;
BEGIN
 IF p_token IS NULL OR p_token !~ '^[A-Za-z0-9_-]{1,128}$'
   OR p_ttl_seconds NOT BETWEEN 90 AND 300 THEN
   RAISE EXCEPTION 'APP18 Live lease: invalid token/ttl';
 END IF;
 INSERT INTO app18.live_poll_lease(singleton,run_token,started_at,expires_at)
 VALUES(true,p_token,clock_timestamp(),clock_timestamp()+make_interval(secs=>p_ttl_seconds))
 ON CONFLICT(singleton) DO UPDATE SET
   run_token=excluded.run_token,started_at=excluded.started_at,expires_at=excluded.expires_at
 WHERE app18.live_poll_lease.expires_at<clock_timestamp()
 RETURNING true INTO v_ok;
 RETURN coalesce(v_ok,false);
END;
$fn$;
CREATE FUNCTION public.app18_live_poll_release_v1(p_token text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE v_ok boolean;
BEGIN
 IF p_token IS NULL THEN RETURN false; END IF;
 DELETE FROM app18.live_poll_lease WHERE singleton AND run_token=p_token
 RETURNING true INTO v_ok;
 RETURN coalesce(v_ok,false);
END;
$fn$;
CREATE FUNCTION public.app18_live_fast_ingest_v1(p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE v_id integer;v_raw jsonb;v_observed timestamptz;v_db_raw jsonb;
        v_last timestamptz;v_result jsonb;
BEGIN
 IF jsonb_typeof(p_payload->'fixture')<>'object'
    OR coalesce(p_payload->'fixture'->>'id','') !~ '^[1-9][0-9]{0,8}$' THEN
   RAISE EXCEPTION 'APP18 Fast Live: invalid fixture ID';
 END IF;
 v_id := (p_payload->'fixture'->>'id')::integer;
 v_raw:=p_payload->'fixture'->'raw';
 IF jsonb_typeof(v_raw)<>'object' OR jsonb_typeof(p_payload->'_app18_observed_at')<>'string' THEN
   RAISE EXCEPTION 'APP18 Fast Live: missing raw payload or observation';
 END IF;
 v_observed:=(p_payload->>'_app18_observed_at')::timestamptz;
 IF v_observed IS NULL OR v_observed > clock_timestamp()+interval '2 minutes'
    OR v_observed < clock_timestamp()-interval '10 minutes' THEN
   RAISE EXCEPTION 'APP18 Fast Live: expired observation';
 END IF;
 PERFORM pg_advisory_xact_lock(199412,v_id);
 SELECT f.live_payload INTO v_db_raw FROM public.fixtures f WHERE f.id=v_id;
 IF NOT FOUND THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unknown_fixture');
 END IF;
 IF EXISTS(SELECT 1 FROM public.processed_fixtures pf WHERE pf.fixture_id=v_id
       AND pf.status IN ('complete','closed_partial')) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','already_consolidated');
 END IF;
 SELECT s.last_full_at INTO v_last FROM app18.live_fast_reconcile s WHERE s.fixture_id=v_id;
 IF v_last IS NOT NULL AND v_last > clock_timestamp()-interval '60 seconds'
    AND v_db_raw IS NOT DISTINCT FROM v_raw THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unchanged_source','app18_fast',true);
 END IF;
 v_result:=public.winalyze_sync_live_guarded_v1(p_payload);
 IF v_result ? 'skipped' THEN RETURN v_result; END IF;
 INSERT INTO app18.live_fast_reconcile(fixture_id,last_full_at)
 VALUES(v_id,clock_timestamp())
 ON CONFLICT(fixture_id) DO UPDATE SET last_full_at=excluded.last_full_at;
 RETURN coalesce(v_result,'{}'::jsonb)||jsonb_build_object('app18_fast',true);
END;
$fn$;
REVOKE ALL ON FUNCTION public.app18_live_poll_acquire_v1(text,integer),
  public.app18_live_poll_release_v1(text),public.app18_live_fast_ingest_v1(jsonb)
  FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app18_live_poll_acquire_v1(text,integer),
  public.app18_live_poll_release_v1(text),public.app18_live_fast_ingest_v1(jsonb) TO postgres;
COMMIT;
