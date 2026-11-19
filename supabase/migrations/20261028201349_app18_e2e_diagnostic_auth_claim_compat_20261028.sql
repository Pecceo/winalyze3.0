BEGIN;
CREATE OR REPLACE FUNCTION app18.emit_e2e_probe_v1(p_nonce uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,app18,public,realtime,auth AS $fn$
DECLARE v_revision bigint; v_updated integer;
BEGIN
 IF (SELECT auth.uid()) IS NULL
    OR coalesce((SELECT auth.jwt())->>'is_anonymous','false')='true'
    OR coalesce((SELECT auth.jwt())->>'role','') <> 'authenticated' THEN
   RAISE EXCEPTION 'APP18 diagnostic requires authenticated session' USING ERRCODE='42501';
 END IF;
 IF clock_timestamp()>='2026-10-30 00:00:00+00'::timestamptz THEN
   RAISE EXCEPTION 'APP18 diagnostic expired' USING ERRCODE='42501';
 END IF;
 IF p_nonce IS NULL THEN RAISE EXCEPTION 'APP18 missing diagnostic nonce'; END IF;
 UPDATE app18.e2e_test_rate SET last_sent_at=clock_timestamp()
 WHERE singleton AND last_sent_at<clock_timestamp()-interval '5 seconds';
 GET DIAGNOSTICS v_updated=ROW_COUNT;
 IF v_updated=0 THEN
   RAISE EXCEPTION 'APP18 diagnostic rate limit: retry in 5 seconds';
 END IF;
 SELECT revision INTO v_revision FROM app18.fixture_revisions WHERE fixture_id=19768834;
 INSERT INTO realtime.messages(payload,event,topic,private,extension)
 VALUES (
  jsonb_build_object('schema_version',1,'fixture_id',19768834,
   'revision',coalesce(v_revision,0),'test_nonce',p_nonce::text,
   'source','postgres','diagnostic_only',true),
  'app18_e2e_probe','live:fixture:19768834',true,'broadcast'
 );
 RETURN jsonb_build_object('sent_from_database',true,
   'topic','live:fixture:19768834','test_nonce',p_nonce::text);
END;
$fn$;
COMMIT;
