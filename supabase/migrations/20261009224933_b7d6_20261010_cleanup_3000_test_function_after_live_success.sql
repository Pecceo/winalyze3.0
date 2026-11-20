
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='10s';
DO $guard$
DECLARE v_current text; v_candidate text; v_backup text;
BEGIN
 v_current:=md5(pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure));
 v_candidate:=md5(pg_get_functiondef('shadow.process_odds_change_inbox_batch3000_canary(integer)'::regprocedure));
 SELECT source_md5 INTO STRICT v_backup FROM private.winai_b7d6_worker_restore_points
 WHERE version='BEFORE_B7D6_WORKER_BATCH_3000_20261010';
 IF v_current<>'7717354321a9f2a703c18332d63980d0'
 OR v_candidate<>'8132e5f001a39a0aa0b921faca35fb3f'
 OR v_backup<>'222f7d868c21dca172e444e1ee2ccc93'
 THEN RAISE EXCEPTION 'B7D6 staging cleanup preconditions failed'; END IF;
END $guard$;
DROP FUNCTION shadow.process_odds_change_inbox_batch3000_canary(integer) RESTRICT;

