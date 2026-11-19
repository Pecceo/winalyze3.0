
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
DO $deploy$
DECLARE
 old_source text;
 stage_source text;
 restore_source text;
 next_source text;
 stage_header text := 'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox_batch_canary(p_limit integer DEFAULT 300)';
 live_header text := 'CREATE OR REPLACE FUNCTION shadow.process_odds_change_inbox(p_limit integer DEFAULT 300)';
BEGIN
 SELECT function_source INTO STRICT restore_source
 FROM private.winai_b7d6_worker_restore_points
 WHERE version='BEFORE_B7D6_WORKER_BATCH_20261010';
 old_source := pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure);
 stage_source := pg_get_functiondef('shadow.process_odds_change_inbox_batch_canary(integer)'::regprocedure);
 IF md5(restore_source)<>'2f14115b955a31b97c0811091a394b3a'
    OR md5(old_source)<>'2f14115b955a31b97c0811091a394b3a'
    OR md5(stage_source)<>'d38123a061b34d629f6e56ef828bdf2f'
    OR position(stage_header IN stage_source)<>1
    OR (SELECT pg_get_userbyid(proowner) FROM pg_proc
        WHERE oid='shadow.process_odds_change_inbox(integer)'::regprocedure)<>'postgres'
    OR NOT has_function_privilege('winai_shadow_writer','shadow.process_odds_change_inbox(integer)','EXECUTE')
    OR position('pg_try_advisory_xact_lock(762103, 20261008)' IN stage_source)=0
 THEN
   RAISE EXCEPTION 'B7D6_BATCH_ROLLOUT_BLOCKED_PRECHECK';
 END IF;
 next_source := replace(stage_source,stage_header,live_header);
 EXECUTE next_source;
 IF pg_get_functiondef('shadow.process_odds_change_inbox(integer)'::regprocedure) IS DISTINCT FROM next_source
    OR NOT has_function_privilege('winai_shadow_writer','shadow.process_odds_change_inbox(integer)','EXECUTE')
 THEN
    RAISE EXCEPTION 'B7D6_BATCH_ROLLOUT_BLOCKED_POSTCHECK';
 END IF;
END $deploy$;

