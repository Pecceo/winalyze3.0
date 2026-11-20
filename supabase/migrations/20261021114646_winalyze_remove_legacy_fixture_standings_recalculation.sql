BEGIN;
SET LOCAL lock_timeout='7s';
SET LOCAL statement_timeout='30s';
DROP TRIGGER IF EXISTS tr_refresh_standings_on_fixtures ON public.fixtures;
DROP FUNCTION IF EXISTS public.trg_refresh_standings_on_fixture_change();
DROP FUNCTION IF EXISTS public.refresh_standings_for_fixture(integer,integer);
DROP FUNCTION IF EXISTS public.refresh_standings_for_context(integer,integer,integer);
COMMIT;
