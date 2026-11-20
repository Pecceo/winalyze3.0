BEGIN;
CREATE TABLE app18.canary_fixtures (
 fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
 authorized_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON app18.canary_fixtures FROM PUBLIC,anon,authenticated;
ALTER TABLE app18.canary_fixtures ENABLE ROW LEVEL SECURITY;

-- Replace only the dark capture function, not the existing data-writer functions.
-- The AND of capture_enabled and membership in canary_fixtures is mandatory.
CREATE OR REPLACE FUNCTION app18.capture_dml()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,app18,public AS $fn$
DECLARE v_old bigint; v_new bigint; old_visible jsonb; new_visible jsonb;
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
 IF NOT EXISTS (SELECT 1 FROM app18.canary_fixtures c WHERE c.fixture_id IN (v_old,v_new)) THEN
   IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
 END IF;
 IF TG_OP='UPDATE' THEN
   old_visible:=to_jsonb(OLD); new_visible:=to_jsonb(NEW);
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
 IF v_old IS NOT NULL AND EXISTS(SELECT 1 FROM app18.canary_fixtures WHERE fixture_id=v_old) THEN
   PERFORM app18.enqueue_fixture(v_old);
 END IF;
 IF v_new IS NOT NULL AND v_new IS DISTINCT FROM v_old
    AND EXISTS(SELECT 1 FROM app18.canary_fixtures WHERE fixture_id=v_new) THEN
   PERFORM app18.enqueue_fixture(v_new);
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$fn$;

CREATE TABLE app18.complete_source_watermark (
 fixture_id integer PRIMARY KEY REFERENCES public.fixtures(id) ON DELETE CASCADE,
 observed_at timestamptz NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE app18.complete_source_watermark ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.complete_source_watermark FROM PUBLIC,anon,authenticated;
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies=off;

CREATE FUNCTION public.app18_upsert_fixtures_guarded_v1(p_rows jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE x jsonb; v_id integer; v_current public.fixtures%ROWTYPE;
        v_saved jsonb:='[]'::jsonb; v_protected boolean;
BEGIN
 IF jsonb_typeof(p_rows)<>'array' OR jsonb_array_length(p_rows)>100 THEN
   RAISE EXCEPTION 'APP18 batch: expected <=100 fixture objects';
 END IF;
 IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_rows) e(value)
   WHERE jsonb_typeof(e.value)<>'object' OR coalesce(e.value->>'id','')!~'^[1-9][0-9]{0,8}$') THEN
   RAISE EXCEPTION 'APP18 batch: invalid fixture id';
 END IF;
 IF EXISTS (SELECT 1 FROM (
   SELECT value->>'id' AS id,count(*) n FROM jsonb_array_elements(p_rows) GROUP BY 1
 ) d WHERE n>1) THEN
   RAISE EXCEPTION 'APP18 batch: duplicate fixture IDs';
 END IF;
 FOR v_id IN SELECT (value->>'id')::integer FROM jsonb_array_elements(p_rows)
             ORDER BY 1 LOOP
   PERFORM pg_advisory_xact_lock(199412,v_id);
 END LOOP;
 FOR x IN SELECT value FROM jsonb_array_elements(p_rows) LOOP
   v_id := (x->>'id')::integer;
   SELECT * INTO v_current FROM public.fixtures WHERE id=v_id FOR UPDATE;
   v_protected := FOUND AND (
      v_current.live_updated_at IS NOT NULL
      OR upper(coalesce(v_current.status,'')) IN
          ('1ST','2ND','HT','BREAK','LIVE','FT','AET','FT_PEN','FTP','AWARDED','PEN_LIVE')
      OR EXISTS (SELECT 1 FROM public.processed_fixtures pf WHERE pf.fixture_id=v_id
              AND pf.status IN ('complete','closed_partial'))
   );
   IF v_protected THEN
     x := (x-'score_snapshot') || jsonb_build_object(
       'status',v_current.status,'score_home',v_current.score_home,
       'score_away',v_current.score_away,'ht_home',v_current.ht_home,
       'ht_away',v_current.ht_away);
   END IF;
   v_saved:=v_saved||jsonb_build_array(x);
 END LOOP;
 RETURN public.upsert_fixtures_batch(v_saved);
END;
$fn$;

CREATE FUNCTION public.app18_sync_fixture_complete_guarded_v1(
 p_fixture jsonb,p_events jsonb,p_match_statistics jsonb,
 p_lineups jsonb,p_player_stats jsonb,p_workflow_name text,
 p_score_snapshot jsonb,p_provider_proof jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,app18 AS $fn$
DECLARE v_id integer; v_status text; v_t timestamptz; v_accepted integer;
 v_home integer; v_away integer;
BEGIN
 IF jsonb_typeof(p_fixture)<>'object'
   OR coalesce(p_fixture->>'id','')!~'^[1-9][0-9]{0,8}$'
   OR jsonb_typeof(p_provider_proof)<>'object' THEN
   RAISE EXCEPTION 'APP18 Complete: invalid fixture or proof';
 END IF;
 v_id:=(p_fixture->>'id')::integer;
 IF coalesce(p_provider_proof->>'fixture_id','')<>v_id::text THEN
   RAISE EXCEPTION 'APP18 Complete: provider fixture identity mismatch';
 END IF;
 v_status:=upper(trim(coalesce(p_fixture->>'status','')));
 IF v_status NOT IN ('FT','AET','FT_PEN','FTP','AWARDED') THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','nonterminal_provider_status');
 END IF;
 IF coalesce(p_provider_proof->>'score_verified','false')<>'true'
   OR coalesce(p_fixture->>'score_home','')!~'^[0-9]+$'
   OR coalesce(p_fixture->>'score_away','')!~'^[0-9]+$'
   OR coalesce(p_provider_proof->>'score_home','')<>(p_fixture->>'score_home')
   OR coalesce(p_provider_proof->>'score_away','')<>(p_fixture->>'score_away') THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unverified_provider_score');
 END IF;
 v_home:=(p_fixture->>'score_home')::integer;
 v_away:=(p_fixture->>'score_away')::integer;
 IF jsonb_typeof(p_events)<>'array'
   OR ((v_home+v_away)>0 AND jsonb_array_length(p_events)=0) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','missing_goal_event_block');
 END IF;
 IF jsonb_typeof(p_provider_proof->'observed_at')<>'string' THEN
   RAISE EXCEPTION 'APP18 Complete: missing observation';
 END IF;
 v_t:=(p_provider_proof->>'observed_at')::timestamptz;
 IF v_t IS NULL OR v_t>clock_timestamp()+interval '2 minutes'
    OR v_t<clock_timestamp()-interval '4 hours' THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','observation_window_expired');
 END IF;
 PERFORM pg_advisory_xact_lock(199412,v_id);
 IF NOT EXISTS(SELECT 1 FROM public.fixtures WHERE id=v_id) THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','unknown_fixture');
 END IF;
 INSERT INTO app18.complete_source_watermark(fixture_id,observed_at)
 VALUES(v_id,v_t) ON CONFLICT(fixture_id) DO UPDATE
 SET observed_at=excluded.observed_at, accepted_at=clock_timestamp()
 WHERE excluded.observed_at>app18.complete_source_watermark.observed_at;
 GET DIAGNOSTICS v_accepted=ROW_COUNT;
 IF v_accepted=0 THEN
   RETURN jsonb_build_object('fixture_id',v_id,'skipped','older_or_duplicate_observation');
 END IF;
 RETURN public.sync_fixture_complete(p_fixture,p_events,p_match_statistics,
                                      p_lineups,p_player_stats,p_workflow_name,p_score_snapshot);
END;
$fn$;

REVOKE ALL ON FUNCTION public.app18_upsert_fixtures_guarded_v1(jsonb)
 FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.app18_sync_fixture_complete_guarded_v1(jsonb,jsonb,jsonb,jsonb,jsonb,text,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app18_upsert_fixtures_guarded_v1(jsonb) TO postgres;
GRANT EXECUTE ON FUNCTION public.app18_sync_fixture_complete_guarded_v1(jsonb,jsonb,jsonb,jsonb,jsonb,text,jsonb,jsonb) TO postgres;
COMMIT;
