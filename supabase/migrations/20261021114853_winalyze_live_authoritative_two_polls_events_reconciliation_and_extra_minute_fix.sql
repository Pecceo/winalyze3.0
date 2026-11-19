BEGIN;
SET LOCAL ROLE winai_function_owner;
DO $patch$
DECLARE
 v_sql text;
 v_count integer;
 v_old text;
 v_new text;
BEGIN
 v_sql := pg_get_functiondef('public.winalyze_sync_live_fixture_v1(jsonb)'::regprocedure);
 v_old := 'v_missing integer:=0;';
 v_new := 'v_missing integer:=0; v_prev_raw jsonb; v_ev_deleted integer:=0;';
 IF position(v_old IN v_sql)=0 THEN RAISE EXCEPTION 'Expected declaration missing'; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 v_old:='PERFORM pg_advisory_xact_lock(199412,v_id);';
 v_new:='PERFORM pg_advisory_xact_lock(199412,v_id); SELECT live_payload INTO v_prev_raw FROM public.fixtures WHERE id=v_id FOR UPDATE;';
 IF position(v_old IN v_sql)=0 THEN RAISE EXCEPTION 'Expected advisory lock missing'; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 v_old:='COALESCE((v_f->>''live_extra_minute'')::integer,f.live_extra_minute)';
 v_new:='CASE WHEN v_f ? ''live_extra_minute'' THEN (v_f->>''live_extra_minute'')::integer ELSE f.live_extra_minute END';
 SELECT (length(v_sql)-length(replace(v_sql,v_old,'')))/length(v_old) INTO v_count;
 IF v_count <> 2 THEN RAISE EXCEPTION 'Expected two extra_minute references, got %',v_count; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 v_old:='WHERE z.id>0';
 v_new:='WHERE z.id>0 AND coalesce(lower(z.raw_event->>''rescinded''),''false'') NOT IN (''true'',''1'',''yes'')';
 IF position(v_old IN v_sql)=0 THEN RAISE EXCEPTION 'Expected events clause missing'; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 v_old:=') SELECT count(*) INTO v_ev FROM w;';
 v_new:=') SELECT count(*) INTO v_ev FROM w;'
 ||chr(10)||'
 IF jsonb_typeof(v_f->''raw''->''events'')=''array''
    AND jsonb_typeof(v_prev_raw->''events'')=''array'' THEN
   IF jsonb_array_length(v_f->''raw''->''events'')>0
      OR (SELECT count(*) FROM public.events WHERE fixture_id=v_id)<=3 THEN
     DELETE FROM public.events AS old_event
     WHERE old_event.fixture_id=v_id
       AND old_event.raw_event IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_f->''raw''->''events'') current_event
         WHERE current_event->>''id''=old_event.id::text
           AND coalesce(lower(current_event->>''rescinded''),''false'') NOT IN (''true'',''1'',''yes'')
       )
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(v_prev_raw->''events'') prior_event
         WHERE prior_event->>''id''=old_event.id::text
           AND coalesce(lower(prior_event->>''rescinded''),''false'') NOT IN (''true'',''1'',''yes'')
       );
     GET DIAGNOSTICS v_ev_deleted=ROW_COUNT;
   END IF;
 END IF;
 ';
 IF position(v_old IN v_sql)=0 THEN RAISE EXCEPTION 'Expected events block missing'; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 v_old:='''events_changed'',v_ev,';
 v_new:='''events_changed'',v_ev,''events_deleted'',v_ev_deleted,';
 IF position(v_old IN v_sql)=0 THEN RAISE EXCEPTION 'Expected output block missing'; END IF;
 v_sql:=replace(v_sql,v_old,v_new);
 EXECUTE v_sql;
END
$patch$;
COMMIT;
