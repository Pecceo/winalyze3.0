-- C-B3 reviewed persistence v2. ADDITIVE. Does not touch raw odds or Brain A artifacts.
CREATE SCHEMA IF NOT EXISTS research_corners;
COMMENT ON SCHEMA research_corners IS 'Corners Brain B shadow research. No betting; append/replay-safe.';

CREATE TABLE IF NOT EXISTS research_corners.cb3_shadow_episode (
    episode_hash text PRIMARY KEY,
    schema_version text NOT NULL DEFAULT 'cb2_decision_episode_v1',
    fixture_id text NOT NULL,
    league_id integer NOT NULL CHECK (league_id IN (8,564,384,82,301)),
    competition_id text NOT NULL,
    season text,
    kickoff_utc timestamptz NOT NULL,
    home_team_id text, away_team_id text,
    home_canonical_team_id text, away_canonical_team_id text,
    identity_map_version text NOT NULL, identity_map_sha256 text NOT NULL,
    brain_a_mode text NOT NULL CHECK (brain_a_mode='FROZEN_PROSPECTIVE'),
    model_id text NOT NULL, model_hash text NOT NULL,
    mu_t double precision NOT NULL, p_home double precision NOT NULL,
    r_t double precision NOT NULL, phi double precision NOT NULL,
    e_h double precision NOT NULL, e_a double precision NOT NULL, e_t double precision NOT NULL,
    joint_pmf_hash text NOT NULL, prediction_hash text NOT NULL,
    canonical_key text NOT NULL, market_family text NOT NULL, market_description text NOT NULL,
    scope text, selection text, line double precision, classification text,
    bookmaker_id integer, decision_anchor text, observed_at_utc timestamptz,
    observation_ts_utc timestamptz, decimal_odds double precision, time_to_kickoff_s bigint,
    effective_win_prob double precision, raw_implied double precision,
    nominal_ev_per_unit double precision, model_market_disagreement double precision,
    fixture_exposure_group_id text, latent_axis text,
    policy_action text NOT NULL DEFAULT 'UNASSESSED_SHADOW' CHECK (policy_action='UNASSESSED_SHADOW'),
    cohort text NOT NULL DEFAULT 'PROSPECTIVE_COLLECTION', cohort_policy_version text,
    cohort_assigned_at timestamptz,
    recorder_version text, engine_version text, mapper_version text, runner_version text,
    inference_version text, feature_builder_version text, state_as_of_timestamp timestamptz,
    label_universe_sha256 text,
    episode_json jsonb NOT NULL,
    trajectory_json jsonb NOT NULL,
    post_decision_json jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    settlement text CHECK (settlement IS NULL OR settlement IN ('WIN','HALF_WIN','PUSH','HALF_LOSS','LOSS','VOID')),
    corners_home integer, corners_away integer, corners_total integer,
    return_per_unit double precision, settlement_provenance text, settled_at timestamptz,
    settlement_status text CHECK (settlement_status IS NULL OR settlement_status='SETTLED'),
    CONSTRAINT cb3_no_bookmaker_settlement CHECK (settlement_provenance IS NULL OR settlement_provenance NOT ILIKE '%bookmaker%'),
    CONSTRAINT cb3_outcome_block_consistent CHECK (
      (settlement IS NULL AND corners_home IS NULL AND corners_away IS NULL AND corners_total IS NULL
       AND return_per_unit IS NULL AND settlement_provenance IS NULL AND settled_at IS NULL AND settlement_status IS NULL)
      OR
      (settlement IS NOT NULL AND corners_home IS NOT NULL AND corners_away IS NOT NULL
       AND corners_total = corners_home + corners_away AND return_per_unit IS NOT NULL
       AND settlement_provenance IS NOT NULL AND settled_at IS NOT NULL AND settlement_status='SETTLED')
    ),
    CONSTRAINT cb3_prematch_json_has_no_outcome CHECK (COALESCE(episode_json->'outcome','null'::jsonb)='null'::jsonb)
);
CREATE INDEX IF NOT EXISTS ix_cb3_shadow_fixture ON research_corners.cb3_shadow_episode(fixture_id);
CREATE INDEX IF NOT EXISTS ix_cb3_shadow_kickoff ON research_corners.cb3_shadow_episode(kickoff_utc);
CREATE INDEX IF NOT EXISTS ix_cb3_shadow_cohort ON research_corners.cb3_shadow_episode(cohort);
CREATE INDEX IF NOT EXISTS ix_cb3_shadow_exposure ON research_corners.cb3_shadow_episode(fixture_exposure_group_id);
CREATE INDEX IF NOT EXISTS ix_cb3_shadow_settled ON research_corners.cb3_shadow_episode(settlement) WHERE settlement IS NOT NULL;

CREATE OR REPLACE FUNCTION research_corners.cb3_enforce_prematch_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - ARRAY['settlement','corners_home','corners_away','corners_total','return_per_unit','settlement_provenance','settled_at','settlement_status'])
     IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['settlement','corners_home','corners_away','corners_total','return_per_unit','settlement_provenance','settled_at','settlement_status'])
  THEN RAISE EXCEPTION 'cb3_shadow_episode: pre-match block is immutable (episode_hash=%)', OLD.episode_hash; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION research_corners.cb3_enforce_settlement_write_once() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.settlement IS NOT NULL AND
     (NEW.settlement,NEW.corners_home,NEW.corners_away,NEW.corners_total,NEW.return_per_unit,NEW.settlement_provenance,NEW.settled_at,NEW.settlement_status)
       IS DISTINCT FROM
     (OLD.settlement,OLD.corners_home,OLD.corners_away,OLD.corners_total,OLD.return_per_unit,OLD.settlement_provenance,OLD.settled_at,OLD.settlement_status)
  THEN RAISE EXCEPTION 'cb3_shadow_episode: entire settlement block is write-once (episode_hash=%)', OLD.episode_hash; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION research_corners.cb3_block_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'cb3_shadow_episode: DELETE/TRUNCATE not permitted'; RETURN NULL; END $$;

DROP TRIGGER IF EXISTS cb3_trg_prematch_immutable ON research_corners.cb3_shadow_episode;
CREATE TRIGGER cb3_trg_prematch_immutable BEFORE UPDATE ON research_corners.cb3_shadow_episode FOR EACH ROW EXECUTE FUNCTION research_corners.cb3_enforce_prematch_immutable();
DROP TRIGGER IF EXISTS cb3_trg_settlement_write_once ON research_corners.cb3_shadow_episode;
CREATE TRIGGER cb3_trg_settlement_write_once BEFORE UPDATE ON research_corners.cb3_shadow_episode FOR EACH ROW EXECUTE FUNCTION research_corners.cb3_enforce_settlement_write_once();
DROP TRIGGER IF EXISTS cb3_trg_block_delete ON research_corners.cb3_shadow_episode;
CREATE TRIGGER cb3_trg_block_delete BEFORE DELETE OR TRUNCATE ON research_corners.cb3_shadow_episode FOR EACH STATEMENT EXECUTE FUNCTION research_corners.cb3_block_delete();

REVOKE ALL ON SCHEMA research_corners FROM PUBLIC;
REVOKE ALL ON research_corners.cb3_shadow_episode FROM PUBLIC;
REVOKE ALL ON FUNCTION research_corners.cb3_enforce_prematch_immutable() FROM PUBLIC;
REVOKE ALL ON FUNCTION research_corners.cb3_enforce_settlement_write_once() FROM PUBLIC;
REVOKE ALL ON FUNCTION research_corners.cb3_block_delete() FROM PUBLIC;
GRANT USAGE,CREATE ON SCHEMA research_corners TO winai_shadow_owner;
GRANT USAGE ON SCHEMA research_corners TO winai_shadow_reader,winai_shadow_writer,winai_shadow_settlement;
GRANT SELECT ON research_corners.cb3_shadow_episode TO winai_shadow_reader;
GRANT SELECT,INSERT ON research_corners.cb3_shadow_episode TO winai_shadow_writer;
GRANT SELECT ON research_corners.cb3_shadow_episode TO winai_shadow_settlement;
GRANT UPDATE(settlement,corners_home,corners_away,corners_total,return_per_unit,settlement_provenance,settled_at,settlement_status) ON research_corners.cb3_shadow_episode TO winai_shadow_settlement;
ALTER TABLE research_corners.cb3_shadow_episode ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_corners.cb3_shadow_episode FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS cb3_p_reader_select ON research_corners.cb3_shadow_episode;
DROP POLICY IF EXISTS cb3_p_writer_select ON research_corners.cb3_shadow_episode;
DROP POLICY IF EXISTS cb3_p_writer_insert ON research_corners.cb3_shadow_episode;
DROP POLICY IF EXISTS cb3_p_settle_select ON research_corners.cb3_shadow_episode;
DROP POLICY IF EXISTS cb3_p_settle_update ON research_corners.cb3_shadow_episode;
CREATE POLICY cb3_p_reader_select ON research_corners.cb3_shadow_episode FOR SELECT TO winai_shadow_reader USING(true);
CREATE POLICY cb3_p_writer_select ON research_corners.cb3_shadow_episode FOR SELECT TO winai_shadow_writer USING(true);
CREATE POLICY cb3_p_writer_insert ON research_corners.cb3_shadow_episode FOR INSERT TO winai_shadow_writer
  WITH CHECK(brain_a_mode='FROZEN_PROSPECTIVE' AND policy_action='UNASSESSED_SHADOW' AND league_id IN(8,564,384,82,301) AND settlement IS NULL);
CREATE POLICY cb3_p_settle_select ON research_corners.cb3_shadow_episode FOR SELECT TO winai_shadow_settlement USING(true);
CREATE POLICY cb3_p_settle_update ON research_corners.cb3_shadow_episode FOR UPDATE TO winai_shadow_settlement USING(settlement IS NULL) WITH CHECK(policy_action='UNASSESSED_SHADOW' AND settlement IS NOT NULL);
GRANT SELECT (id,league_id,name,current) ON public.seasons TO winai_shadow_writer;
GRANT SELECT (fixture_id,corners_home,corners_away,shots_home,shots_away) ON public.match_statistics TO winai_shadow_writer;
GRANT SELECT (fixture_id,corners_home,corners_away) ON public.match_statistics TO winai_shadow_settlement;
ALTER FUNCTION research_corners.cb3_enforce_prematch_immutable() OWNER TO winai_shadow_owner;
ALTER FUNCTION research_corners.cb3_enforce_settlement_write_once() OWNER TO winai_shadow_owner;
ALTER FUNCTION research_corners.cb3_block_delete() OWNER TO winai_shadow_owner;
ALTER TABLE research_corners.cb3_shadow_episode OWNER TO winai_shadow_owner;
ALTER SCHEMA research_corners OWNER TO winai_shadow_owner;
