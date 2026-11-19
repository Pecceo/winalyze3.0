
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
DO $deploy$
DECLARE d text; stage text; v_backup_hash text;
BEGIN
 SELECT b.source_md5 INTO STRICT v_backup_hash
 FROM private.winai_b7d6_worker_restore_points b
 WHERE b.version='BEFORE_B7D6_WORKER_BATCH_3000_20261010';
 d:=pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure);
 stage:=pg_get_functiondef('shadow.process_odds_change_inbox_batch3000_canary(integer)'::regprocedure);
 IF v_backup_hash <> '222f7d868c21dca172e444e1ee2ccc93'
 OR md5(d)<>'222f7d868c21dca172e444e1ee2ccc93'
 OR md5(stage)<>'8132e5f001a39a0aa0b921faca35fb3f'
 OR position('pg_try_advisory_xact_lock(762103, 20261008)' IN stage)=0
 OR position('THEN 3000 ELSE' IN stage)=0
 OR (SELECT pg_get_userbyid(proowner)
   FROM pg_proc WHERE oid='shadow.process_odds_change_inbox(integer)'::regprocedure)<>'postgres'
 THEN
   RAISE EXCEPTION 'B7D6_DEPLOY_3000_PRECHECK_FAIL';
 END IF;
 stage:=replace(stage,
 'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox_batch3000_canary(p_limit integer DEFAULT 300)',
 'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox(p_limit integer DEFAULT 300)');
 EXECUTE stage;
 IF pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure) IS DISTINCT FROM stage
  OR NOT has_function_privilege('winai_shadow_writer','shadow.process_odds_change_inbox(integer)','EXECUTE')
 THEN RAISE EXCEPTION 'B7D6_DEPLOY_3000_POSTCHECK_FAIL'; END IF;
END $deploy$;

