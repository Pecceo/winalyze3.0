BEGIN;

CREATE OR REPLACE FUNCTION app11_private.prevent_snapshot_fact_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_snapshot_id uuid;
  v_status text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.snapshot_id IS DISTINCT FROM OLD.snapshot_id THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_FACT_MOVE_FORBIDDEN';
  END IF;
  v_snapshot_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.snapshot_id ELSE NEW.snapshot_id END;
  SELECT s.status INTO v_status
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = v_snapshot_id
  FOR UPDATE;

  IF NOT FOUND AND TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 AND v_status IN ('retained', 'superseded') THEN
    RETURN OLD;
  END IF;
  IF v_status IS DISTINCT FROM 'building' THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_FACTS_IMMUTABLE';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

ALTER FUNCTION app11_private.prevent_snapshot_fact_mutation() OWNER TO postgres;
REVOKE ALL ON FUNCTION app11_private.prevent_snapshot_fact_mutation()
  FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
