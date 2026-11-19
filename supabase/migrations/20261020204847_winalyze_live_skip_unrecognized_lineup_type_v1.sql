BEGIN;
SET LOCAL ROLE winai_function_owner;
DO $body$
DECLARE v_sql text; v_old text := 'LEFT JOIN public.type ty ON ty.id=z.type_id';
BEGIN
 v_sql := pg_get_functiondef('public.winalyze_sync_live_fixture_v1(jsonb)'::regprocedure);
 IF position(v_old in v_sql)=0 THEN RAISE EXCEPTION 'Live function expected JOIN not found, abort'; END IF;
 v_sql := replace(v_sql, v_old, 'JOIN public.type ty ON ty.id=z.type_id');
 EXECUTE v_sql;
END
$body$;
COMMIT;
