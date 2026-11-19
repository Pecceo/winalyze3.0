BEGIN;
CREATE FUNCTION app18.should_capture_fixture_v1(p_fixture_id bigint)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public,app18
AS $fn$
SELECT CASE WHEN p_fixture_id IS NULL OR p_fixture_id<=0 THEN FALSE ELSE
 EXISTS (SELECT 1 FROM app18.canary_fixtures c WHERE c.fixture_id=p_fixture_id)
 OR EXISTS (
  SELECT 1 FROM public.fixtures f
  WHERE f.id=p_fixture_id
    AND f.date>=now()-interval '8 hours'
    AND f.date<=now()+interval '4 hours'
 )
END;
$fn$;
REVOKE ALL ON FUNCTION app18.should_capture_fixture_v1(bigint) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION app18.capture_dml()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,app18,public AS $fn$
DECLARE
 v_old bigint;v_new bigint;
 old_visible jsonb;new_visible jsonb;
 v_old_capture boolean:=false;v_new_capture boolean:=false;
BEGIN
 IF NOT COALESCE((SELECT capture_enabled FROM app18.runtime_flags WHERE singleton),false) THEN
   IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
 END IF;
 IF TG_OP IN ('DELETE','UPDATE') THEN
   IF TG_TABLE_NAME='fixtures' THEN v_old:=OLD.id; ELSE v_old:=OLD.fixture_id; END IF;
 END IF;
 IF TG_OP IN ('INSERT','UPDATE') THEN
   IF TG_TABLE_NAME='fixtures' THEN v_new:=NEW.id; ELSE v_new:=NEW.fixture_id; END IF;
 END IF;
 v_old_capture:=app18.should_capture_fixture_v1(v_old);
 v_new_capture:=app18.should_capture_fixture_v1(v_new);
 IF NOT (v_old_capture OR v_new_capture) THEN
   IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
 END IF;
 IF TG_OP='UPDATE' THEN
   old_visible:=to_jsonb(OLD);new_visible:=to_jsonb(NEW);
   IF TG_TABLE_NAME='fixtures' THEN
     old_visible:=old_visible-'last_updated'-'live_updated_at'-'live_payload';
     new_visible:=new_visible-'last_updated'-'live_updated_at'-'live_payload';
   ELSIF TG_TABLE_NAME='processed_fixtures' THEN
     old_visible:=jsonb_build_object('fixture_id',OLD.fixture_id,'status',OLD.status);
     new_visible:=jsonb_build_object('fixture_id',NEW.fixture_id,'status',NEW.status);
   ELSE
     old_visible:=old_visible-'last_updated'-'created_at'-'raw_event';
     new_visible:=new_visible-'last_updated'-'created_at'-'raw_event';
   END IF;
   IF old_visible=new_visible THEN RETURN NEW; END IF;
 END IF;
 IF v_old_capture AND v_old IS NOT NULL THEN PERFORM app18.enqueue_fixture(v_old); END IF;
 IF v_new_capture AND v_new IS NOT NULL AND v_new IS DISTINCT FROM v_old THEN
   PERFORM app18.enqueue_fixture(v_new);
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$fn$;
COMMIT;
