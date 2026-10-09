-- C-B3.6 PIT history ledger: append-only revision EVENTS of the match-state the sidecar OBSERVED.
--
-- WHY: public.match_statistics is mutable latest-state with NO temporal/revision provenance
-- (audited 2026-10-07: 0 timestamp columns, 0 triggers, in-place upsert). A pinned-T0 transfer
-- replay therefore cannot be proven correction-immune against it. This ledger records, append-only,
-- each observed revision EVENT of a fixture's corner/shots state with observed_at_utc, so Brain A
-- can reconstruct history strictly AS-OF T0 (observed_at_utc <= T0 AND kickoff < T0).
--
-- REVISION IDENTITY (GATE 1): a revision is an EVENT, not a content hash. revision_event_id is an
-- autonomous identity PK; content_hash is a SEPARATE column. Ordering is by observed_at (event
-- time), never by content, so an A->B->A sequence produces THREE events and as-of(T2)=A is correct.
-- UNIQUE(fixture_id, observed_at_utc) guarantees at most one revision per fixture per observation
-- instant: two DIFFERENT contents at the SAME observed_at raise (FAIL CLOSED), never silently merge.
-- The recorder skips an unchanged re-observation (A->A) by comparing to the fixture's latest event.
--
-- No historical provenance exists before the first observation: PIT_LEDGER_EPOCH_START =
-- MIN(observed_at_utc). Episodes with observation_ts < epoch start FAIL CLOSED (runtime). The sealed
-- 567_pit_state_20261005.json is a SEPARATE certification and is NOT backfilled here as if observed live.
--
-- SECURITY: RLS ENABLED + FORCED; the dedicated sidecar login gets SELECT+INSERT ONLY (no UPDATE/
-- DELETE policy, no BYPASSRLS, not widened to anon/authenticated/service_role/winai_shadow_writer).
-- APPEND-ONLY: UPDATE and DELETE/TRUNCATE are blocked by triggers (RAISE). Owned by winai_shadow_owner
-- (schema owner); applied via SET ROLE like the other research_corners migrations. Idempotent.
--
-- SCOPE: additive. Brain A, adapter 567, the certified scanner, the native path, cb3_shadow_episode,
-- and migration 20261007190000 are all UNCHANGED. Apply order: 20261007190000 FIRST (the recorder
-- needs sidecar SELECT visibility on match_statistics to OBSERVE the source), then this migration.

SET ROLE winai_shadow_owner;

CREATE TABLE IF NOT EXISTS research_corners.cb3_match_state_revision (
  revision_event_id   bigint      GENERATED ALWAYS AS IDENTITY,
  fixture_id          bigint      NOT NULL,
  observed_at_utc     timestamptz NOT NULL,
  content_hash        text        NOT NULL,
  league_id           integer     NOT NULL,
  season_id           integer,
  fixture_kickoff_utc timestamptz NOT NULL,
  fixture_status      text        NOT NULL,
  home_team_id        bigint      NOT NULL,
  away_team_id        bigint      NOT NULL,
  corners_home        integer,
  corners_away        integer,
  shots_home          integer,
  shots_away          integer,
  source              text        NOT NULL DEFAULT 'public.match_statistics',
  recorder_version    text        NOT NULL,
  CONSTRAINT cb3_msr_pk PRIMARY KEY (revision_event_id),
  CONSTRAINT cb3_msr_one_obs_per_fixture UNIQUE (fixture_id, observed_at_utc)
);

CREATE INDEX IF NOT EXISTS cb3_msr_asof_idx
  ON research_corners.cb3_match_state_revision (league_id, fixture_id, observed_at_utc DESC, revision_event_id DESC);

CREATE INDEX IF NOT EXISTS cb3_msr_epoch_idx
  ON research_corners.cb3_match_state_revision (league_id, observed_at_utc);

-- Append-only enforcement (mirrors cb3_shadow_episode block_delete pattern).
CREATE OR REPLACE FUNCTION research_corners.cb3_msr_block_update() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'cb3_match_state_revision: UPDATE not permitted (append-only, revision_event_id=%)', OLD.revision_event_id; RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION research_corners.cb3_msr_block_delete() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'cb3_match_state_revision: DELETE/TRUNCATE not permitted (append-only)'; RETURN NULL; END $$;

DROP TRIGGER IF EXISTS cb3_msr_trg_block_update ON research_corners.cb3_match_state_revision;

CREATE TRIGGER cb3_msr_trg_block_update BEFORE UPDATE ON research_corners.cb3_match_state_revision
  FOR EACH ROW EXECUTE FUNCTION research_corners.cb3_msr_block_update();

DROP TRIGGER IF EXISTS cb3_msr_trg_block_delete ON research_corners.cb3_match_state_revision;

CREATE TRIGGER cb3_msr_trg_block_delete BEFORE DELETE OR TRUNCATE ON research_corners.cb3_match_state_revision
  FOR EACH STATEMENT EXECUTE FUNCTION research_corners.cb3_msr_block_delete();

REVOKE ALL ON research_corners.cb3_match_state_revision FROM PUBLIC;

REVOKE ALL ON FUNCTION research_corners.cb3_msr_block_update() FROM PUBLIC;

REVOKE ALL ON FUNCTION research_corners.cb3_msr_block_delete() FROM PUBLIC;

-- Least privilege: the dedicated sidecar login only. SELECT + INSERT, never UPDATE/DELETE.
GRANT SELECT, INSERT ON research_corners.cb3_match_state_revision TO winai_cb3_sidecar_login;

ALTER TABLE research_corners.cb3_match_state_revision ENABLE ROW LEVEL SECURITY;

ALTER TABLE research_corners.cb3_match_state_revision FORCE  ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cb3_msr_p_sidecar_select ON research_corners.cb3_match_state_revision;

CREATE POLICY cb3_msr_p_sidecar_select ON research_corners.cb3_match_state_revision
  FOR SELECT TO winai_cb3_sidecar_login USING (true);

DROP POLICY IF EXISTS cb3_msr_p_sidecar_insert ON research_corners.cb3_match_state_revision;

CREATE POLICY cb3_msr_p_sidecar_insert ON research_corners.cb3_match_state_revision
  FOR INSERT TO winai_cb3_sidecar_login WITH CHECK (true);

ALTER FUNCTION research_corners.cb3_msr_block_update() OWNER TO winai_shadow_owner;

ALTER FUNCTION research_corners.cb3_msr_block_delete() OWNER TO winai_shadow_owner;

ALTER TABLE research_corners.cb3_match_state_revision OWNER TO winai_shadow_owner;

RESET ROLE;
