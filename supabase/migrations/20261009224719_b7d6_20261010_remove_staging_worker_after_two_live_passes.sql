
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='10s';
DO $cleanup$
DECLARE current_md5 text; stage_md5 text; backup_md5 text;
BEGIN
 current_md5:=md5(pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure));
 stage_md5:=md5(pg_get_functiondef('shadow.process_odds_change_inbox_batch_canary(integer)'::regprocedure));
 SELECT source_md5 INTO STRICT backup_md5
 FROM private.winai_b7d6_worker_restore_points
 WHERE version='BEFORE_B7D6_WORKER_BATCH_20261010';
 IF current_md5 <> '222f7d868c21dca172e444e1ee2ccc93'
  OR stage_md5 <> 'd38123a061b34d629f6e56ef828bdf2f'
  OR backup_md5 <> '2f14115b955a31b97c0811091a394b3a'
 THEN RAISE EXCEPTION 'B7D6_STAGING_CLEANUP_BLOCKED'; END IF;
END $cleanup$;
DROP FUNCTION shadow.process_odds_change_inbox_batch_canary(integer) RESTRICT;

