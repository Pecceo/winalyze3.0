
INSERT INTO private.winai_b7d6_worker_restore_points
 (version,function_identity,function_source,source_md5,function_owner)
SELECT 'BEFORE_B7D6_WORKER_BATCH_3000_20261010',
 p.oid::regprocedure::text,
 pg_get_functiondef(p.oid),
 md5(pg_get_functiondef(p.oid)),
 pg_get_userbyid(p.proowner)
FROM pg_proc p
WHERE p.oid='shadow.process_odds_change_inbox(integer)'::regprocedure
 AND md5(pg_get_functiondef(p.oid))='222f7d868c21dca172e444e1ee2ccc93'
 AND pg_get_userbyid(p.proowner)='postgres'
ON CONFLICT (version) DO NOTHING;
DO $stage$
DECLARE
 src text:=pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure);
 digest text;
 newbody text;
BEGIN
 SELECT source_md5 INTO STRICT digest FROM private.winai_b7d6_worker_restore_points
  WHERE version='BEFORE_B7D6_WORKER_BATCH_3000_20261010';
 IF md5(src) <> '222f7d868c21dca172e444e1ee2ccc93'
   OR digest <> '222f7d868c21dca172e444e1ee2ccc93'
   OR position('THEN 1500 ELSE' IN src) = 0
   OR position('pg_try_advisory_xact_lock(762103, 20261008)' IN src)=0
 THEN RAISE EXCEPTION 'B7D6_3000_TEST_PRECONDITION_FAIL'; END IF;
 newbody:=replace(src,
  'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox(p_limit integer DEFAULT 300)',
  'CREATE FUNCTION shadow.process_odds_change_inbox_batch3000_canary(p_limit integer DEFAULT 300)');
 newbody:=replace(newbody,'THEN 1500 ELSE','THEN 3000 ELSE');
 EXECUTE newbody;
END $stage$;
REVOKE ALL ON FUNCTION shadow.process_odds_change_inbox_batch3000_canary(integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION shadow.process_odds_change_inbox_batch3000_canary(integer) TO winai_shadow_writer;

