BEGIN;
CREATE SCHEMA IF NOT EXISTS app18;
REVOKE ALL ON SCHEMA app18 FROM PUBLIC, anon;
CREATE TABLE IF NOT EXISTS app18.fixture_revisions (
    fixture_id integer PRIMARY KEY,
    revision bigint NOT NULL CHECK (revision > 0),
    core_rev bigint NOT NULL CHECK (core_rev > 0),
    events_rev bigint NOT NULL CHECK (events_rev > 0),
    statistics_rev bigint NOT NULL CHECK (statistics_rev > 0),
    lineups_rev bigint NOT NULL CHECK (lineups_rev > 0),
    core_hash text NOT NULL,
    events_hash text NOT NULL,
    statistics_hash text NOT NULL,
    lineups_hash text NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS app18.pending_fixture_changes (
    transaction_key text NOT NULL,
    fixture_id integer NOT NULL,
    PRIMARY KEY(transaction_key, fixture_id)
);
CREATE TABLE IF NOT EXISTS app18.runtime_flags (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  broadcast_enabled boolean NOT NULL DEFAULT false,
  capture_enabled boolean NOT NULL DEFAULT false
);
INSERT INTO app18.runtime_flags(singleton,broadcast_enabled,capture_enabled)
VALUES (true,false,false) ON CONFLICT (singleton) DO NOTHING;
REVOKE ALL ON app18.runtime_flags FROM PUBLIC,anon,authenticated;
ALTER TABLE app18.fixture_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app18.pending_fixture_changes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app18.fixture_revisions, app18.pending_fixture_changes FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app18 TO authenticated;
GRANT SELECT ON app18.fixture_revisions TO authenticated;
CREATE POLICY app18_authenticated_read_revisions ON app18.fixture_revisions
  FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE FUNCTION app18.processing_status(p_fixture_id integer)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, app18
AS $fn$
  SELECT pf.status FROM public.processed_fixtures pf
  WHERE pf.fixture_id=p_fixture_id
$fn$;
CREATE FUNCTION app18.visible_state(p_fixture_id integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, public, app18
AS $fn$
  SELECT jsonb_build_object(
   'core', COALESCE((
     SELECT jsonb_build_object(
       'id', f.id, 'date', f.date, 'league_id', f.league_id,
       'home_team_id', f.home_team_id, 'away_team_id', f.away_team_id,
       'status', f.status, 'score_home', f.score_home, 'score_away', f.score_away,
       'ht_home', f.ht_home, 'ht_away', f.ht_away,
       'minute', f.live_minute, 'extra_minute', f.live_extra_minute,
       'period_id', f.live_period_id,
       'lineups_home', f.lineups_home, 'lineups_away', f.lineups_away,
       'processing_status', app18.processing_status(f.id)
     ) FROM public.fixtures f
     WHERE f.id=p_fixture_id
   ), jsonb_build_object('deleted',true)),
   'events', COALESCE((
     SELECT jsonb_agg(jsonb_build_object(
       'id',e.id, 'type',e.type,'minute',e.minute,'extra_minute',e.extra_minute,
       'player_id',e.player_id,'related_player_id',e.related_player_id,
       'participant_id',e.participant_id,'info',e.info
     ) ORDER BY e.minute NULLS LAST,e.extra_minute NULLS LAST,e.id)
     FROM public.events e WHERE e.fixture_id=p_fixture_id
   ), '[]'::jsonb),
   'statistics', COALESCE((
     SELECT to_jsonb(m) - 'fixture_id' - 'last_updated'
     FROM public.match_statistics m WHERE m.fixture_id=p_fixture_id
   ), '{}'::jsonb),
   'lineups', COALESCE((
     SELECT jsonb_agg(jsonb_build_object(
       'player_id',l.player_id, 'team_id',l.team_id,
       'type_id',l.type_id,'formation_field',l.formation_field
     ) ORDER BY l.team_id,l.player_id)
     FROM public.lineups l WHERE l.fixture_id=p_fixture_id
   ), '[]'::jsonb)
  );
$fn$;
CREATE FUNCTION app18.enqueue_fixture(p_fixture_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, app18, public
AS $fn$
BEGIN
 IF p_fixture_id IS NULL OR p_fixture_id <= 0 OR p_fixture_id > 2147483647 THEN RETURN; END IF;
 INSERT INTO app18.pending_fixture_changes(transaction_key,fixture_id)
 VALUES (pg_current_xact_id()::text,p_fixture_id::integer)
 ON CONFLICT DO NOTHING;
END;
$fn$;
CREATE FUNCTION app18.capture_dml()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, app18, public
AS $fn$
DECLARE
 old_fixture bigint;
 new_fixture bigint;
 old_visual jsonb;
 new_visual jsonb;
BEGIN
 IF NOT COALESCE((SELECT capture_enabled FROM app18.runtime_flags WHERE singleton),false) THEN
   IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
 END IF;
 IF TG_OP IN ('UPDATE','DELETE') THEN
   IF TG_TABLE_NAME = 'fixtures' THEN old_fixture := OLD.id;
   ELSE old_fixture := OLD.fixture_id; END IF;
 END IF;
 IF TG_OP IN ('UPDATE','INSERT') THEN
   IF TG_TABLE_NAME = 'fixtures' THEN new_fixture := NEW.id;
   ELSE new_fixture := NEW.fixture_id; END IF;
 END IF;
 IF TG_OP = 'UPDATE' THEN
   old_visual := to_jsonb(OLD);
   new_visual := to_jsonb(NEW);
   IF TG_TABLE_NAME='fixtures' THEN
     old_visual := old_visual - 'last_updated' - 'live_updated_at' - 'live_payload';
     new_visual := new_visual - 'last_updated' - 'live_updated_at' - 'live_payload';
   ELSIF TG_TABLE_NAME='processed_fixtures' THEN
     old_visual := jsonb_build_object('fixture_id', OLD.fixture_id, 'status', OLD.status);
     new_visual := jsonb_build_object('fixture_id', NEW.fixture_id, 'status', NEW.status);
   ELSE
     old_visual := old_visual - 'last_updated' - 'created_at' - 'raw_event';
     new_visual := new_visual - 'last_updated' - 'created_at' - 'raw_event';
   END IF;
   IF old_visual = new_visual THEN RETURN NEW; END IF;
 END IF;
 IF old_fixture IS NOT NULL THEN PERFORM app18.enqueue_fixture(old_fixture); END IF;
 IF new_fixture IS NOT NULL AND new_fixture IS DISTINCT FROM old_fixture THEN
   PERFORM app18.enqueue_fixture(new_fixture);
 END IF;
 IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$fn$;
CREATE FUNCTION app18.flush_fixture()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, app18, public, realtime
AS $fn$
DECLARE
 v_state jsonb; h_core text; h_events text; h_stats text; h_lineups text;
 r app18.fixture_revisions%ROWTYPE;
 out_revision bigint; out_core bigint; out_events bigint; out_stats bigint; out_lineups bigint;
 d_core boolean; d_events boolean; d_stats boolean; d_lineups boolean;
 changed text[];
BEGIN
 DELETE FROM app18.pending_fixture_changes
 WHERE transaction_key=NEW.transaction_key AND fixture_id=NEW.fixture_id;
 PERFORM pg_advisory_xact_lock(182018, NEW.fixture_id);
 v_state := app18.visible_state(NEW.fixture_id);
 h_core := md5((v_state->'core')::text);
 h_events := md5((v_state->'events')::text);
 h_stats := md5((v_state->'statistics')::text);
 h_lineups := md5((v_state->'lineups')::text);
 SELECT * INTO r FROM app18.fixture_revisions WHERE fixture_id=NEW.fixture_id FOR UPDATE;
 IF NOT FOUND THEN
   d_core:=true;d_events:=true;d_stats:=true;d_lineups:=true;
   out_revision:=1;out_core:=1;out_events:=1;out_stats:=1;out_lineups:=1;
   INSERT INTO app18.fixture_revisions
     (fixture_id,revision,core_rev,events_rev,statistics_rev,lineups_rev,
      core_hash,events_hash,statistics_hash,lineups_hash)
   VALUES (NEW.fixture_id,1,1,1,1,1,h_core,h_events,h_stats,h_lineups);
 ELSE
   d_core := r.core_hash IS DISTINCT FROM h_core;
   d_events := r.events_hash IS DISTINCT FROM h_events;
   d_stats := r.statistics_hash IS DISTINCT FROM h_stats;
   d_lineups := r.lineups_hash IS DISTINCT FROM h_lineups;
   IF NOT (d_core OR d_events OR d_stats OR d_lineups) THEN RETURN NULL; END IF;
   out_revision:=r.revision+1;
   out_core:=r.core_rev+d_core::int;
   out_events:=r.events_rev+d_events::int;
   out_stats:=r.statistics_rev+d_stats::int;
   out_lineups:=r.lineups_rev+d_lineups::int;
   UPDATE app18.fixture_revisions SET
     revision=out_revision,core_rev=out_core,events_rev=out_events,
     statistics_rev=out_stats,lineups_rev=out_lineups,
     core_hash=h_core,events_hash=h_events,statistics_hash=h_stats,
     lineups_hash=h_lineups,changed_at=clock_timestamp()
   WHERE fixture_id=NEW.fixture_id;
 END IF;
 changed:=ARRAY[]::text[];
 IF d_core THEN changed:=array_append(changed,'core'); END IF;
 IF d_events THEN changed:=array_append(changed,'events'); END IF;
 IF d_stats THEN changed:=array_append(changed,'statistics'); END IF;
 IF d_lineups THEN changed:=array_append(changed,'lineups'); END IF;
 IF (SELECT f.broadcast_enabled FROM app18.runtime_flags f WHERE f.singleton) THEN
   PERFORM realtime.send(
      jsonb_build_object('schema_version',1,'fixture_id',NEW.fixture_id,
        'revision',out_revision,'sections',jsonb_build_object(
         'core',out_core,'events',out_events,'statistics',out_stats,'lineups',out_lineups),
        'changed',to_jsonb(changed)),
      'fixture_changed','live:fixture:' || NEW.fixture_id::text,true);
 END IF;
 RETURN NULL;
END;
$fn$;
CREATE TRIGGER app18_dirty_fixture AFTER INSERT OR UPDATE OR DELETE ON public.fixtures
 FOR EACH ROW EXECUTE FUNCTION app18.capture_dml();
CREATE TRIGGER app18_dirty_event AFTER INSERT OR UPDATE OR DELETE ON public.events
 FOR EACH ROW EXECUTE FUNCTION app18.capture_dml();
CREATE TRIGGER app18_dirty_stat AFTER INSERT OR UPDATE OR DELETE ON public.match_statistics
 FOR EACH ROW EXECUTE FUNCTION app18.capture_dml();
CREATE TRIGGER app18_dirty_lineup AFTER INSERT OR UPDATE OR DELETE ON public.lineups
 FOR EACH ROW EXECUTE FUNCTION app18.capture_dml();
CREATE TRIGGER app18_dirty_processed AFTER INSERT OR UPDATE OR DELETE ON public.processed_fixtures
 FOR EACH ROW EXECUTE FUNCTION app18.capture_dml();
CREATE CONSTRAINT TRIGGER app18_flush_transaction
 AFTER INSERT ON app18.pending_fixture_changes
 DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION app18.flush_fixture();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app18 FROM PUBLIC, anon, authenticated;
COMMIT;
