
CREATE TABLE IF NOT EXISTS private.winai_b7d6_worker_restore_points (
 version text PRIMARY KEY,
 function_identity text NOT NULL,
 function_source text NOT NULL,
 source_md5 text NOT NULL,
 function_owner text NOT NULL,
 captured_at_utc timestamptz NOT NULL DEFAULT clock_timestamp(),
 CONSTRAINT b7d6_worker_backup_nonempty CHECK(length(function_source)>1000)
);
REVOKE ALL ON private.winai_b7d6_worker_restore_points FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.winai_b7d6_worker_restore_points(version,function_identity,function_source,source_md5,function_owner)
SELECT 'BEFORE_B7D6_WORKER_BATCH_20261010',p.oid::regprocedure::text,pg_get_functiondef(p.oid),md5(pg_get_functiondef(p.oid)),pg_get_userbyid(p.proowner)
FROM pg_proc p
WHERE p.oid='shadow.process_odds_change_inbox(integer)'::regprocedure
  AND md5(pg_get_functiondef(p.oid))='2f14115b955a31b97c0811091a394b3a'
  AND pg_get_userbyid(p.proowner)='postgres'
ON CONFLICT(version) DO NOTHING;
DO $guard$
DECLARE d text;
BEGIN
 SELECT function_source INTO STRICT d FROM private.winai_b7d6_worker_restore_points
 WHERE version='BEFORE_B7D6_WORKER_BATCH_20261010';
 IF md5(d)<>'2f14115b955a31b97c0811091a394b3a' THEN
  RAISE EXCEPTION 'B7D6 worker backup checksum mismatch';
 END IF;
END $guard$;
DO $stage$
DECLARE
 orig text:= pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure);
 staged text;
 oldline text:='v_limit integer := least(greatest(coalesce(p_limit,300),1),500);';
 newline text:='v_limit integer := CASE WHEN coalesce(p_limit,300) >= 500 THEN 1500 ELSE least(greatest(coalesce(p_limit,300),1),500) END;';
BEGIN
 IF md5(orig)<>'2f14115b955a31b97c0811091a394b3a'
    OR position(oldline IN orig)=0 OR position('pg_try_advisory_xact_lock(762103, 20261008)' IN orig)=0
 THEN RAISE EXCEPTION 'B7D6 worker source/serial lock parity mismatch'; END IF;
 staged :=replace(orig,
 'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox(p_limit integer DEFAULT 300)',
 'CREATE FUNCTION shadow.process_odds_change_inbox_batch_canary(p_limit integer DEFAULT 300)');
 staged :=replace(staged,oldline,newline);
 EXECUTE staged;
END $stage$;
REVOKE ALL ON FUNCTION shadow.process_odds_change_inbox_batch_canary(integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION shadow.process_odds_change_inbox_batch_canary(integer) TO winai_shadow_writer;
COMMENT ON FUNCTION shadow.process_odds_change_inbox_batch_canary(integer)
 IS 'B7D6 stage, 1500 when p_limit >= 500; original logic otherwise identical; never publish to n8n before certification';

