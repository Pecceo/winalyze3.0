BEGIN;
SET LOCAL lock_timeout='10s';
SET LOCAL statement_timeout='15s';
CREATE TRIGGER app18_quality_stats_incremental_update
 AFTER UPDATE ON public.match_statistics
 REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
 FOR EACH STATEMENT EXECUTE FUNCTION app18.quality_refresh_on_actual_update_v1();
COMMIT;
