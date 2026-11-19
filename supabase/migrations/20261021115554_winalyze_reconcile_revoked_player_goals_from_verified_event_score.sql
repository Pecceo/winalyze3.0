BEGIN;
SET LOCAL ROLE winai_function_owner;
DO $patch$
DECLARE v_sql text; v_anchor text; v_insert text;
BEGIN
 v_sql:=pg_get_functiondef('public.winalyze_sync_live_fixture_v1(jsonb)'::regprocedure);
 IF position('v_player_goals_corrected integer:=0;' IN v_sql)>0 THEN
   RAISE EXCEPTION 'Already patched';
 END IF;
 IF position('v_missing integer:=0; v_prev_raw jsonb; v_ev_deleted integer:=0;' IN v_sql)=0 THEN
   RAISE EXCEPTION 'Version mismatch: missing expected declaration';
 END IF;
 v_sql:=replace(v_sql,
  'v_missing integer:=0; v_prev_raw jsonb; v_ev_deleted integer:=0;',
  'v_missing integer:=0; v_prev_raw jsonb; v_ev_deleted integer:=0; v_player_goals_corrected integer:=0;');
 v_anchor:= ' WITH src AS (SELECT * FROM jsonb_to_recordset(COALESCE(p_payload->''sidelined'',''[]''::jsonb))';
 IF position(v_anchor IN v_sql)=0 THEN
   RAISE EXCEPTION 'Expected sidelined block missing';
 END IF;
 v_insert:= $code$
 -- A goals total can be retracted by SportMonks independently of the lineup player stats.
 -- Reconcile ONLY when the provider score matches the complete event goal list
 -- and the player attribution has remained stable over two consecutive snapshots.
 IF jsonb_typeof(v_f->'raw'->'events')='array'
    AND jsonb_typeof(v_prev_raw->'events')='array'
    AND jsonb_typeof(v_f->'raw'->'lineups')='array'
    AND (v_f->>'score_home') ~ '^[0-9]+$'
    AND (v_f->>'score_away') ~ '^[0-9]+$'
    AND (SELECT count(*) FROM jsonb_array_elements(v_f->'raw'->'events') ev
         WHERE ev->>'type_id' IN ('14','15','16')
           AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes'))
        = ((v_f->>'score_home')::int + (v_f->>'score_away')::int)
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_f->'raw'->'events') ev
      WHERE ev->>'type_id' IN ('14','16')
        AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes')
        AND coalesce(ev->>'player_id','') !~ '^[0-9]+$'
    )
 THEN
   UPDATE public.player_stats_match AS pm
   SET goals=(
     SELECT count(*)::int FROM jsonb_array_elements(v_f->'raw'->'events') ev
     WHERE ev->>'type_id' IN ('14','16')
       AND ev->>'player_id'=pm.player_id::text
       AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes'))
   WHERE pm.fixture_id=v_id AND coalesce(pm.goals,0)>(
     SELECT count(*)::int FROM jsonb_array_elements(v_f->'raw'->'events') ev
     WHERE ev->>'type_id' IN ('14','16')
       AND ev->>'player_id'=pm.player_id::text
       AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes'))
   AND EXISTS (SELECT 1 FROM jsonb_array_elements(v_f->'raw'->'lineups') lu
      WHERE lu->>'player_id'=pm.player_id::text AND jsonb_typeof(lu->'details')='array')
   AND (SELECT count(*) FROM jsonb_array_elements(v_prev_raw->'events') ev
     WHERE ev->>'type_id' IN ('14','16') AND ev->>'player_id'=pm.player_id::text
       AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes'))
     = (SELECT count(*) FROM jsonb_array_elements(v_f->'raw'->'events') ev
     WHERE ev->>'type_id' IN ('14','16') AND ev->>'player_id'=pm.player_id::text
       AND coalesce(lower(ev->>'rescinded'),'false') NOT IN ('true','1','yes'));
   GET DIAGNOSTICS v_player_goals_corrected=ROW_COUNT;
 END IF;
$code$;
 v_sql:=replace(v_sql,v_anchor,v_insert||v_anchor);
 IF position('''events_deleted'',v_ev_deleted,' IN v_sql)=0 THEN RAISE EXCEPTION 'Expected result block missing'; END IF;
 v_sql:=replace(v_sql,'''events_deleted'',v_ev_deleted,',
  '''events_deleted'',v_ev_deleted,''player_goals_corrected'',v_player_goals_corrected,');
 EXECUTE v_sql;
END
$patch$;
COMMIT;
