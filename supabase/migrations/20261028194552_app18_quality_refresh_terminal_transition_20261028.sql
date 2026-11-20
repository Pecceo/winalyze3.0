BEGIN;
SET LOCAL lock_timeout='10s';
SET LOCAL statement_timeout='15s';
CREATE TRIGGER app18_quality_refresh_when_fixture_terminal
 AFTER UPDATE OF status ON public.fixtures
 FOR EACH ROW
 WHEN (OLD.status IS DISTINCT FROM NEW.status)
 EXECUTE FUNCTION app18.quality_refresh_on_terminal_state_v1();
COMMIT;
