
CREATE TABLE shadow.odds_change_inbox (
  event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  observed_at_utc timestamptz NOT NULL DEFAULT clock_timestamp(),
  source_identifier bigint NOT NULL,
  event_origin text NOT NULL CHECK (event_origin IN ('INSERT','UPDATE')),
  fixture_id integer, league_id integer, market_id integer, bookmaker_id integer,
  market_description text, label text, name text, participants text, sort_order integer,
  decimal_odds numeric, total numeric, handicap numeric, stopped boolean,
  probability text, dp3 numeric,
  source_created_at timestamptz, source_updated_at timestamptz,
  latest_bookmaker_update timestamptz, source_row_updated_at_utc timestamptz,
  fixture_kickoff_utc timestamptz, fixture_status text,
  processed_at timestamptz, processing_action text
);
CREATE INDEX odds_change_inbox_pending_idx ON shadow.odds_change_inbox (event_id) WHERE processed_at IS NULL;
CREATE INDEX odds_change_inbox_source_idx ON shadow.odds_change_inbox (source_identifier,event_id) WHERE processed_at IS NULL;
ALTER TABLE shadow.odds_change_inbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON shadow.odds_change_inbox FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA shadow TO service_role;
GRANT INSERT ON shadow.odds_change_inbox TO service_role;
GRANT USAGE ON SEQUENCE shadow.odds_change_inbox_event_id_seq TO service_role;
GRANT SELECT ON shadow.odds_change_inbox TO winai_shadow_writer;
GRANT UPDATE (processed_at, processing_action) ON shadow.odds_change_inbox TO winai_shadow_writer;
CREATE POLICY odds_inbox_reader ON shadow.odds_change_inbox FOR SELECT TO winai_shadow_writer USING (true);
CREATE POLICY odds_inbox_processor ON shadow.odds_change_inbox FOR UPDATE TO winai_shadow_writer USING (true) WITH CHECK (true);
CREATE TABLE shadow.odds_change_processor_runs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  completed_at_utc timestamptz NOT NULL DEFAULT clock_timestamp(),
  processed integer NOT NULL, raw_inserted integer NOT NULL,
  first_seen integer NOT NULL, quote_changes integer NOT NULL,
  quarantined integer NOT NULL, not_prematch integer NOT NULL, skipped integer NOT NULL
);
ALTER TABLE shadow.odds_change_processor_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON shadow.odds_change_processor_runs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON shadow.odds_change_processor_runs TO winai_shadow_writer;
GRANT USAGE ON SEQUENCE shadow.odds_change_processor_runs_id_seq TO winai_shadow_writer;
CREATE POLICY odds_runs_writer ON shadow.odds_change_processor_runs FOR INSERT TO winai_shadow_writer WITH CHECK (true);
CREATE POLICY odds_runs_reader ON shadow.odds_change_processor_runs FOR SELECT TO winai_shadow_writer USING (true);
CREATE FUNCTION shadow.enqueue_odds_economic_change()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $body$
DECLARE v_kickoff timestamptz; v_status text;
BEGIN
  SELECT f.date, upper(btrim(f.status)) INTO v_kickoff,v_status
  FROM public.fixtures f WHERE f.id=NEW.fixture_id;
  INSERT INTO shadow.odds_change_inbox (
    source_identifier,event_origin,fixture_id,league_id,market_id,bookmaker_id,
    market_description,label,name,participants,sort_order,decimal_odds,total,
    handicap,stopped,probability,dp3,source_created_at,source_updated_at,
    latest_bookmaker_update,source_row_updated_at_utc,fixture_kickoff_utc,fixture_status)
  VALUES (
    NEW.id,TG_OP,NEW.fixture_id,NEW.league_id,NEW.market_id,NEW.bookmaker_id,
    NEW.market_description,NEW.label,NEW.name,NEW.participants,NEW.sort_order,
    NEW.value,NEW.total,NEW.handicap,NEW.stopped,NEW.probability,NEW.dp3,
    NEW.source_created_at,NEW.source_updated_at,NEW.latest_bookmaker_update,
    NEW.last_updated,v_kickoff,v_status);
  RETURN NEW;
END;
$body$;
REVOKE ALL ON FUNCTION shadow.enqueue_odds_economic_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION shadow.enqueue_odds_economic_change() TO service_role;
