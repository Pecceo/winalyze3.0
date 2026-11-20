BEGIN;
CREATE OR REPLACE FUNCTION app18.quality_refresh_on_actual_insert_v1()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE x record;
BEGIN
 FOR x IN SELECT DISTINCT fixture_id FROM new_rows WHERE fixture_id IS NOT NULL LOOP
   PERFORM app18.refresh_quality_for_fixture_v1(x.fixture_id::integer);
 END LOOP;
 RETURN NULL;
END;
$fn$;
CREATE FUNCTION app18.quality_refresh_on_actual_update_v1()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE x record;
BEGIN
 FOR x IN
   SELECT DISTINCT n.fixture_id FROM new_rows n
   JOIN old_rows o ON o.fixture_id=n.fixture_id
   WHERE n.fixture_id IS NOT NULL AND
      (n.big_chances_home,n.big_chances_away,n.shots_inside_home,n.shots_inside_away)
      IS DISTINCT FROM
      (o.big_chances_home,o.big_chances_away,o.shots_inside_home,o.shots_inside_away)
 LOOP
   PERFORM app18.refresh_quality_for_fixture_v1(x.fixture_id::integer);
 END LOOP;
 RETURN NULL;
END;
$fn$;
CREATE FUNCTION app18.quality_refresh_on_terminal_state_v1()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
BEGIN
 IF upper(coalesce(OLD.status,'')) IN('FT','AET','PEN')
    OR upper(coalesce(NEW.status,'')) IN('FT','AET','PEN') THEN
   PERFORM app18.refresh_quality_for_fixture_v1(NEW.id);
 END IF;
 RETURN NEW;
END;
$fn$;
REVOKE ALL ON FUNCTION app18.quality_refresh_on_actual_insert_v1(),
 app18.quality_refresh_on_actual_update_v1(),app18.quality_refresh_on_terminal_state_v1()
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app18.quality_refresh_on_actual_update_v1(),
 app18.quality_refresh_on_terminal_state_v1() TO postgres;
COMMIT;
