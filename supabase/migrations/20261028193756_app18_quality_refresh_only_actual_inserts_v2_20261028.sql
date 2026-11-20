BEGIN;
SET LOCAL lock_timeout='12s';
SET LOCAL statement_timeout='18s';
DROP TRIGGER trg_refresh_quality_on_matchstats ON public.match_statistics;
CREATE TRIGGER trg_refresh_quality_on_matchstats
 AFTER INSERT ON public.match_statistics
 REFERENCING NEW TABLE AS new_rows
 FOR EACH STATEMENT EXECUTE FUNCTION app18.quality_refresh_on_actual_insert_v1();
COMMIT;
