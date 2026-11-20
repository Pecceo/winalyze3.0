BEGIN;
CREATE FUNCTION app18.quality_refresh_on_actual_insert_v1()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public, app18
AS $fn$
BEGIN
 IF EXISTS (SELECT 1 FROM new_rows LIMIT 1) THEN
   PERFORM public.fn_refresh_team_quality_stats();
 END IF;
 RETURN NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION app18.quality_refresh_on_actual_insert_v1() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app18.quality_refresh_on_actual_insert_v1() TO postgres;
COMMIT;
