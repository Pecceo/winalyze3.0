-- APP-11 prototype storage and read contract. This migration adds an isolated
-- schema; it does not alter source tables, shared RPCs, writers, or workflows.
BEGIN;

DO $preflight$
BEGIN
  IF to_regprocedure('public.get_app11_player_goals_page(uuid,text,text,text,text,bigint,bigint,text,integer,text)') IS NOT NULL
     OR to_regprocedure('public.get_app11_team_goals_ranking(uuid,text,text,text)') IS NOT NULL THEN
    RAISE EXCEPTION 'APP11_PUBLIC_RPC_SIGNATURE_ALREADY_EXISTS';
  END IF;
  IF to_regprocedure('public.unaccent(text)') IS NULL THEN
    RAISE EXCEPTION 'APP11_REQUIRED_PUBLIC_UNACCENT_FUNCTION_MISSING';
  END IF;
END;
$preflight$;

CREATE SCHEMA app11_private;
REVOKE ALL ON SCHEMA app11_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app11_private TO anon, authenticated, service_role;

CREATE TABLE app11_private.snapshot_scopes (
  league_id bigint NOT NULL CHECK (league_id > 0),
  season_id bigint NOT NULL CHECK (season_id > 0),
  next_generation bigint NOT NULL DEFAULT 0 CHECK (next_generation >= 0),
  current_generation bigint NOT NULL DEFAULT 0 CHECK (current_generation >= 0 AND current_generation <= next_generation),
  current_snapshot_id uuid,
  PRIMARY KEY (league_id, season_id)
);

CREATE TABLE app11_private.statistics_snapshots (
  snapshot_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id bigint NOT NULL,
  season_id bigint NOT NULL,
  generation bigint NOT NULL CHECK (generation > 0),
  build_key uuid NOT NULL,
  metric_contract_version text NOT NULL CHECK (btrim(metric_contract_version) <> ''),
  sample_policy_version text NOT NULL CHECK (btrim(sample_policy_version) <> ''),
  eligibility_policy_version text NOT NULL CHECK (btrim(eligibility_policy_version) <> ''),
  contract_manifest jsonb NOT NULL,
  source_manifest jsonb NOT NULL,
  is_synthetic boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'building'
    CHECK (status IN ('building', 'published', 'retained', 'superseded')),
  phase_coverage text NOT NULL DEFAULT 'unknown'
    CHECK (phase_coverage IN ('single_phase', 'multi_phase', 'unknown')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz,
  retained_at timestamptz,
  UNIQUE (league_id, season_id, generation),
  UNIQUE (snapshot_id, league_id, season_id, generation),
  UNIQUE (league_id, season_id, build_key),
  FOREIGN KEY (league_id, season_id)
    REFERENCES app11_private.snapshot_scopes (league_id, season_id)
    ON DELETE RESTRICT,
  CHECK (jsonb_typeof(contract_manifest) = 'object'),
  CHECK (jsonb_typeof(source_manifest) = 'object'),
  CHECK (
    (status = 'building' AND published_at IS NULL)
    OR (status <> 'building' AND published_at IS NOT NULL)
  ),
  CHECK ((status = 'retained') = (retained_at IS NOT NULL))
);

CREATE UNIQUE INDEX app11_one_published_snapshot_per_scope_idx
  ON app11_private.statistics_snapshots (league_id, season_id)
  WHERE status = 'published';

CREATE TABLE app11_private.snapshot_build_keys (
  league_id bigint NOT NULL,
  season_id bigint NOT NULL,
  build_key uuid NOT NULL,
  generation bigint NOT NULL CHECK (generation > 0),
  snapshot_id uuid,
  metric_contract_version text NOT NULL,
  sample_policy_version text NOT NULL,
  eligibility_policy_version text NOT NULL,
  contract_manifest jsonb NOT NULL,
  source_manifest jsonb NOT NULL,
  is_synthetic boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (league_id, season_id, build_key),
  FOREIGN KEY (league_id, season_id)
    REFERENCES app11_private.snapshot_scopes (league_id, season_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (snapshot_id)
    REFERENCES app11_private.statistics_snapshots (snapshot_id)
    ON DELETE SET NULL,
  CHECK (jsonb_typeof(contract_manifest) = 'object'),
  CHECK (jsonb_typeof(source_manifest) = 'object')
);

ALTER TABLE app11_private.snapshot_scopes ENABLE ROW LEVEL SECURITY;

ALTER TABLE app11_private.snapshot_scopes
  ADD CONSTRAINT app11_snapshot_scopes_current_snapshot_fk
  FOREIGN KEY (current_snapshot_id, league_id, season_id, current_generation)
  REFERENCES app11_private.statistics_snapshots (snapshot_id, league_id, season_id, generation)
  ON DELETE RESTRICT;
ALTER TABLE app11_private.snapshot_scopes
  ADD CONSTRAINT app11_snapshot_scopes_current_generation_check
  CHECK (
    (current_snapshot_id IS NULL AND current_generation = 0)
    OR (current_snapshot_id IS NOT NULL AND current_generation > 0)
  );

CREATE OR REPLACE FUNCTION app11_private.enforce_snapshot_scope_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_SCOPE_DELETE_FORBIDDEN';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF ROW(NEW.league_id, NEW.season_id) IS DISTINCT FROM ROW(OLD.league_id, OLD.season_id)
       OR NEW.next_generation < OLD.next_generation
       OR NEW.current_generation < OLD.current_generation THEN
      RAISE EXCEPTION 'APP11_SNAPSHOT_SCOPE_IDENTITY_OR_GENERATION_IMMUTABLE';
    END IF;
  END IF;

  IF NEW.current_snapshot_id IS NOT NULL THEN
    SELECT s.* INTO v_snapshot
    FROM app11_private.statistics_snapshots s
    WHERE s.snapshot_id = NEW.current_snapshot_id;
    IF NOT FOUND
       OR v_snapshot.league_id IS DISTINCT FROM NEW.league_id
       OR v_snapshot.season_id IS DISTINCT FROM NEW.season_id
       OR v_snapshot.generation IS DISTINCT FROM NEW.current_generation
       OR v_snapshot.status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'APP11_CURRENT_SNAPSHOT_SCOPE_MISMATCH';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER app11_snapshot_scope_lifecycle_guard
  BEFORE INSERT OR UPDATE OR DELETE ON app11_private.snapshot_scopes
  FOR EACH ROW EXECUTE FUNCTION app11_private.enforce_snapshot_scope_lifecycle();

CREATE TABLE app11_private.fixture_facts (
  snapshot_id uuid NOT NULL REFERENCES app11_private.statistics_snapshots (snapshot_id) ON DELETE CASCADE,
  fixture_id bigint NOT NULL CHECK (fixture_id > 0),
  match_at timestamptz,
  finalized boolean NOT NULL,
  stage_id text,
  phase_metadata_verified boolean NOT NULL DEFAULT false,
  home_team_id bigint NOT NULL CHECK (home_team_id > 0),
  home_team_name text NOT NULL CHECK (btrim(home_team_name) <> ''),
  home_team_logo_url text,
  away_team_id bigint NOT NULL CHECK (away_team_id > 0),
  away_team_name text NOT NULL CHECK (btrim(away_team_name) <> ''),
  away_team_logo_url text,
  goal_metric_eligibility text NOT NULL
    CHECK (goal_metric_eligibility IN ('eligible', 'excluded', 'unverified')),
  team_goal_source text NOT NULL
    CHECK (team_goal_source IN ('played_score', 'administrative_only', 'missing', 'unverified')),
  home_goals integer,
  away_goals integer,
  player_goal_coverage_basis text NOT NULL
    CHECK (player_goal_coverage_basis IN ('validated_player_appearance_set', 'synthetic_explicit', 'unknown')),
  player_goal_observations_expected integer,
  player_goal_observations_observed integer NOT NULL DEFAULT 0,
  PRIMARY KEY (snapshot_id, fixture_id),
  CHECK (home_team_id <> away_team_id),
  CHECK (stage_id IS NULL OR btrim(stage_id) <> ''),
  CHECK (home_goals IS NULL OR home_goals >= 0),
  CHECK (away_goals IS NULL OR away_goals >= 0),
  CHECK (player_goal_observations_expected IS NULL OR player_goal_observations_expected >= 0),
  CHECK (player_goal_observations_observed >= 0),
  CHECK (
    (player_goal_coverage_basis = 'unknown' AND player_goal_observations_expected IS NULL)
    OR (
      player_goal_coverage_basis <> 'unknown'
      AND player_goal_observations_expected IS NOT NULL
      AND player_goal_observations_observed <= player_goal_observations_expected
    )
  ),
  CHECK (
    team_goal_source <> 'played_score'
    OR (goal_metric_eligibility = 'eligible' AND home_goals IS NOT NULL AND away_goals IS NOT NULL)
  )
);

CREATE TABLE app11_private.player_goal_contributions (
  snapshot_id uuid NOT NULL,
  fixture_id bigint NOT NULL,
  player_id bigint NOT NULL CHECK (player_id > 0),
  player_name text NOT NULL CHECK (btrim(player_name) <> ''),
  player_photo_url text,
  team_id bigint NOT NULL CHECK (team_id > 0),
  team_name text NOT NULL CHECK (btrim(team_name) <> ''),
  team_logo_url text,
  personal_goals integer,
  personal_goals_verified boolean NOT NULL,
  own_goals integer,
  own_goals_verified boolean NOT NULL,
  appearance boolean,
  appearance_verified boolean NOT NULL,
  minutes numeric(8, 2),
  minutes_verified boolean NOT NULL,
  PRIMARY KEY (snapshot_id, fixture_id, player_id),
  FOREIGN KEY (snapshot_id, fixture_id)
    REFERENCES app11_private.fixture_facts (snapshot_id, fixture_id)
    ON DELETE CASCADE,
  CHECK (personal_goals IS NULL OR personal_goals >= 0),
  CHECK (own_goals IS NULL OR own_goals >= 0),
  CHECK (NOT personal_goals_verified OR personal_goals IS NOT NULL),
  CHECK (NOT own_goals_verified OR own_goals IS NOT NULL),
  CHECK (NOT appearance_verified OR appearance IS TRUE),
  CHECK (minutes IS NULL OR minutes >= 0),
  CHECK (NOT minutes_verified OR minutes IS NOT NULL)
);

-- Independent denominator population from verified player appearances. A missing
-- goal row remains visible as a coverage gap instead of disappearing from the denominator.
CREATE TABLE app11_private.player_goal_expected_observations (
  snapshot_id uuid NOT NULL,
  fixture_id bigint NOT NULL,
  player_id bigint NOT NULL CHECK (player_id > 0),
  team_id bigint NOT NULL CHECK (team_id > 0),
  team_name text NOT NULL CHECK (btrim(team_name) <> ''),
  PRIMARY KEY (snapshot_id, fixture_id, player_id),
  FOREIGN KEY (snapshot_id, fixture_id)
    REFERENCES app11_private.fixture_facts (snapshot_id, fixture_id)
    ON DELETE CASCADE
);

CREATE TABLE app11_private.snapshot_leases (
  lease_id uuid PRIMARY KEY,
  snapshot_id uuid NOT NULL REFERENCES app11_private.statistics_snapshots (snapshot_id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (expires_at > created_at)
);

CREATE INDEX app11_fixture_facts_snapshot_eligibility_idx
  ON app11_private.fixture_facts (snapshot_id, finalized, goal_metric_eligibility);
CREATE INDEX app11_player_goal_snapshot_team_player_idx
  ON app11_private.player_goal_contributions (snapshot_id, team_id, player_id, fixture_id);
CREATE INDEX app11_player_goal_snapshot_player_idx
  ON app11_private.player_goal_contributions (snapshot_id, player_id, fixture_id);
CREATE INDEX app11_snapshot_lease_snapshot_expiry_idx
  ON app11_private.snapshot_leases (snapshot_id, expires_at);

ALTER TABLE app11_private.statistics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE app11_private.fixture_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app11_private.player_goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app11_private.player_goal_expected_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE app11_private.player_goal_expected_observations FORCE ROW LEVEL SECURITY;
ALTER TABLE app11_private.snapshot_leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE app11_private.snapshot_build_keys ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA app11_private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA app11_private FROM service_role;

CREATE POLICY app11_snapshots_read_published
  ON app11_private.statistics_snapshots FOR SELECT TO anon, authenticated
  USING (status IN ('published', 'retained') AND NOT is_synthetic);
CREATE POLICY app11_fixture_facts_read_published
  ON app11_private.fixture_facts FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app11_private.statistics_snapshots s
      WHERE s.snapshot_id = fixture_facts.snapshot_id
        AND s.status IN ('published', 'retained')
        AND NOT s.is_synthetic
    )
  );
CREATE POLICY app11_player_goals_read_published
  ON app11_private.player_goal_contributions FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app11_private.statistics_snapshots s
      WHERE s.snapshot_id = player_goal_contributions.snapshot_id
        AND s.status IN ('published', 'retained')
        AND NOT s.is_synthetic
    )
  );
CREATE POLICY app11_player_goal_expected_read_published
  ON app11_private.player_goal_expected_observations FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM app11_private.statistics_snapshots s
      WHERE s.snapshot_id = player_goal_expected_observations.snapshot_id
        AND s.status IN ('published', 'retained')
        AND NOT s.is_synthetic
    )
  );
CREATE POLICY app11_builder_scopes_read
  ON app11_private.snapshot_scopes FOR SELECT TO service_role
  USING (true);
CREATE POLICY app11_builder_snapshots_read
  ON app11_private.statistics_snapshots FOR SELECT TO service_role
  USING (true);
CREATE POLICY app11_builder_fixture_facts_write
  ON app11_private.fixture_facts FOR ALL TO service_role
  USING (true) WITH CHECK (true);
CREATE POLICY app11_builder_player_goals_write
  ON app11_private.player_goal_contributions FOR ALL TO service_role
  USING (true) WITH CHECK (true);
CREATE POLICY app11_builder_expected_observations_write
  ON app11_private.player_goal_expected_observations FOR ALL TO service_role
  USING (true) WITH CHECK (true);
CREATE POLICY app11_builder_leases_read
  ON app11_private.snapshot_leases FOR SELECT TO service_role
  USING (true);

GRANT SELECT ON app11_private.statistics_snapshots,
  app11_private.fixture_facts,
  app11_private.player_goal_contributions,
  app11_private.player_goal_expected_observations TO anon, authenticated;
GRANT SELECT ON app11_private.snapshot_scopes,
  app11_private.statistics_snapshots,
  app11_private.fixture_facts,
  app11_private.player_goal_contributions,
  app11_private.player_goal_expected_observations,
  app11_private.snapshot_leases TO service_role;
GRANT INSERT, UPDATE, DELETE ON app11_private.fixture_facts,
  app11_private.player_goal_contributions,
  app11_private.player_goal_expected_observations TO service_role;

CREATE OR REPLACE FUNCTION app11_private.prevent_snapshot_fact_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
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

CREATE TRIGGER app11_00_snapshot_fact_guard
  BEFORE INSERT OR UPDATE OR DELETE ON app11_private.fixture_facts
  FOR EACH ROW EXECUTE FUNCTION app11_private.prevent_snapshot_fact_mutation();
CREATE TRIGGER app11_00_snapshot_fact_guard
  BEFORE INSERT OR UPDATE OR DELETE ON app11_private.player_goal_contributions
  FOR EACH ROW EXECUTE FUNCTION app11_private.prevent_snapshot_fact_mutation();
CREATE TRIGGER app11_00_snapshot_fact_guard
  BEFORE INSERT OR UPDATE OR DELETE ON app11_private.player_goal_expected_observations
  FOR EACH ROW EXECUTE FUNCTION app11_private.prevent_snapshot_fact_mutation();

CREATE OR REPLACE FUNCTION app11_private.validate_player_goal_participant()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_home_team_id bigint;
  v_away_team_id bigint;
  v_finalized boolean;
  v_eligibility text;
BEGIN
  SELECT f.home_team_id, f.away_team_id, f.finalized, f.goal_metric_eligibility
    INTO v_home_team_id, v_away_team_id, v_finalized, v_eligibility
  FROM app11_private.fixture_facts f
  WHERE f.snapshot_id = NEW.snapshot_id AND f.fixture_id = NEW.fixture_id;

  IF NOT FOUND OR NEW.team_id NOT IN (v_home_team_id, v_away_team_id) THEN
    RAISE EXCEPTION 'APP11_PLAYER_TEAM_NOT_IN_FIXTURE';
  END IF;
  IF v_finalized IS NOT TRUE OR v_eligibility <> 'eligible' THEN
    RAISE EXCEPTION 'APP11_PLAYER_CONTRIBUTION_OUTSIDE_ELIGIBLE_FIXTURE';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER app11_player_goal_expected_participant_guard
  BEFORE INSERT OR UPDATE ON app11_private.player_goal_expected_observations
  FOR EACH ROW EXECUTE FUNCTION app11_private.validate_player_goal_participant();
CREATE TRIGGER app11_player_goal_participant_guard
  BEFORE INSERT OR UPDATE ON app11_private.player_goal_contributions
  FOR EACH ROW EXECUTE FUNCTION app11_private.validate_player_goal_participant();

CREATE OR REPLACE FUNCTION app11_private.enforce_snapshot_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'building'
       OR NEW.published_at IS NOT NULL
       OR NEW.retained_at IS NOT NULL
       OR NEW.phase_coverage IS DISTINCT FROM 'unknown' THEN
      RAISE EXCEPTION 'APP11_SNAPSHOT_MUST_START_BUILDING';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'superseded' AND OLD.status <> 'retained' THEN
      RAISE EXCEPTION 'APP11_ONLY_RETAINED_SNAPSHOTS_CAN_BE_DELETED';
    END IF;
    IF EXISTS (
      SELECT 1 FROM app11_private.snapshot_leases l
      WHERE l.snapshot_id = OLD.snapshot_id AND l.expires_at > clock_timestamp()
    ) THEN
      RAISE EXCEPTION 'APP11_SNAPSHOT_HAS_ACTIVE_LEASE';
    END IF;
    RETURN OLD;
  END IF;

  IF ROW(
      NEW.snapshot_id, NEW.league_id, NEW.season_id, NEW.generation, NEW.build_key,
      NEW.metric_contract_version, NEW.sample_policy_version,
      NEW.eligibility_policy_version, NEW.contract_manifest, NEW.source_manifest,
      NEW.is_synthetic, NEW.created_at
    ) IS DISTINCT FROM ROW(
      OLD.snapshot_id, OLD.league_id, OLD.season_id, OLD.generation, OLD.build_key,
      OLD.metric_contract_version, OLD.sample_policy_version,
      OLD.eligibility_policy_version, OLD.contract_manifest, OLD.source_manifest,
      OLD.is_synthetic, OLD.created_at
    ) THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_DEFINITION_IMMUTABLE';
  END IF;

  IF NOT (
    (OLD.status = 'building' AND NEW.status IN ('published', 'superseded'))
    OR (OLD.status = 'published' AND NEW.status = 'retained')
  ) THEN
    RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_STATE_TRANSITION';
  END IF;

  IF OLD.status = 'building' AND NEW.status IN ('published', 'superseded') THEN
    IF NEW.published_at IS NULL OR NEW.retained_at IS NOT NULL THEN
      RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_PUBLICATION_METADATA';
    END IF;
  ELSIF OLD.status = 'published' AND NEW.status = 'retained' THEN
    IF NEW.published_at IS DISTINCT FROM OLD.published_at
       OR NEW.phase_coverage IS DISTINCT FROM OLD.phase_coverage
       OR NEW.retained_at IS NULL
       OR NEW.retained_at < OLD.published_at THEN
      RAISE EXCEPTION 'APP11_SNAPSHOT_PUBLICATION_METADATA_IMMUTABLE';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER app11_snapshot_lifecycle_guard
  BEFORE INSERT OR UPDATE OR DELETE ON app11_private.statistics_snapshots
  FOR EACH ROW EXECUTE FUNCTION app11_private.enforce_snapshot_lifecycle();

CREATE OR REPLACE FUNCTION app11_private.begin_snapshot(
  p_league_id bigint,
  p_season_id bigint,
  p_build_key uuid,
  p_metric_contract_version text,
  p_sample_policy_version text,
  p_eligibility_policy_version text,
  p_contract_manifest jsonb,
  p_source_manifest jsonb,
  p_is_synthetic boolean DEFAULT false
)
RETURNS TABLE(snapshot_id uuid, generation bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_scope app11_private.snapshot_scopes%ROWTYPE;
  v_existing app11_private.snapshot_build_keys%ROWTYPE;
  v_snapshot_id uuid;
BEGIN
  IF p_league_id IS NULL OR p_season_id IS NULL OR p_league_id <= 0 OR p_season_id <= 0
     OR p_build_key IS NULL OR p_is_synthetic IS NULL THEN
    RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_SCOPE';
  END IF;
  IF btrim(coalesce(p_metric_contract_version, '')) = ''
     OR btrim(coalesce(p_sample_policy_version, '')) = ''
     OR btrim(coalesce(p_eligibility_policy_version, '')) = ''
     OR jsonb_typeof(p_contract_manifest) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_source_manifest) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'APP11_INVALID_SNAPSHOT_MANIFEST';
  END IF;
  -- Player thresholds are required only when the manifest defines or certifies
  -- Player Goals. A Goal-only snapshot must not invent unused cut-offs.
  IF p_contract_manifest #> '{sample_policy,player_goals}' IS NOT NULL
     OR p_contract_manifest #>> '{metric_availability,player_goals,certification}' = 'certified' THEN
    IF jsonb_typeof(p_contract_manifest #> '{sample_policy,player_goals}') IS DISTINCT FROM 'object'
       OR jsonb_typeof(p_contract_manifest #> '{sample_policy,player_goals,total}') IS DISTINCT FROM 'number'
       OR jsonb_typeof(p_contract_manifest #> '{sample_policy,player_goals,per_match}') IS DISTINCT FROM 'number'
       OR jsonb_typeof(p_contract_manifest #> '{sample_policy,player_goals,per90}') IS DISTINCT FROM 'number'
       OR coalesce((p_contract_manifest #>> '{sample_policy,player_goals,total}') ~ '^[1-9][0-9]{0,9}$', false) IS NOT TRUE
       OR coalesce((p_contract_manifest #>> '{sample_policy,player_goals,per_match}') ~ '^[1-9][0-9]{0,9}$', false) IS NOT TRUE
       OR coalesce((p_contract_manifest #>> '{sample_policy,player_goals,per90}') ~ '^[1-9][0-9]{0,9}$', false) IS NOT TRUE
       OR length(p_contract_manifest #>> '{sample_policy,player_goals,total}') = 10
         AND (p_contract_manifest #>> '{sample_policy,player_goals,total}') > '2147483647' COLLATE "C"
       OR length(p_contract_manifest #>> '{sample_policy,player_goals,per_match}') = 10
         AND (p_contract_manifest #>> '{sample_policy,player_goals,per_match}') > '2147483647' COLLATE "C"
       OR length(p_contract_manifest #>> '{sample_policy,player_goals,per90}') = 10
         AND (p_contract_manifest #>> '{sample_policy,player_goals,per90}') > '2147483647' COLLATE "C" THEN
      RAISE EXCEPTION 'APP11_INVALID_PLAYER_GOALS_SAMPLE_POLICY';
    END IF;
  END IF;

  INSERT INTO app11_private.snapshot_scopes (league_id, season_id)
  VALUES (p_league_id, p_season_id)
  ON CONFLICT (league_id, season_id) DO NOTHING;

  SELECT sc.* INTO v_scope
  FROM app11_private.snapshot_scopes sc
  WHERE sc.league_id = p_league_id AND sc.season_id = p_season_id
  FOR UPDATE;

  SELECT b.* INTO v_existing
  FROM app11_private.snapshot_build_keys b
  WHERE b.league_id = p_league_id
    AND b.season_id = p_season_id
    AND b.build_key = p_build_key;
  IF FOUND THEN
    IF ROW(
        v_existing.metric_contract_version, v_existing.sample_policy_version,
        v_existing.eligibility_policy_version, v_existing.contract_manifest,
        v_existing.source_manifest, v_existing.is_synthetic
      ) IS DISTINCT FROM ROW(
        p_metric_contract_version, p_sample_policy_version,
        p_eligibility_policy_version, p_contract_manifest,
        p_source_manifest, p_is_synthetic
      ) THEN
      RAISE EXCEPTION 'APP11_BUILD_KEY_REUSED_WITH_DIFFERENT_MANIFEST';
    END IF;
    IF v_existing.snapshot_id IS NULL THEN
      RAISE EXCEPTION 'APP11_BUILD_KEY_EXPIRED';
    END IF;
    RETURN QUERY SELECT v_existing.snapshot_id, v_existing.generation;
    RETURN;
  END IF;

  UPDATE app11_private.snapshot_scopes sc
    SET next_generation = sc.next_generation + 1
  WHERE sc.league_id = p_league_id AND sc.season_id = p_season_id
  RETURNING sc.next_generation INTO generation;

  INSERT INTO app11_private.statistics_snapshots (
    league_id, season_id, generation, build_key, metric_contract_version,
    sample_policy_version, eligibility_policy_version, contract_manifest,
    source_manifest, is_synthetic
  ) VALUES (
    p_league_id, p_season_id, generation, p_build_key, p_metric_contract_version,
    p_sample_policy_version, p_eligibility_policy_version, p_contract_manifest,
    p_source_manifest, p_is_synthetic
  ) RETURNING statistics_snapshots.snapshot_id INTO v_snapshot_id;

  INSERT INTO app11_private.snapshot_build_keys (
    league_id, season_id, build_key, generation, snapshot_id,
    metric_contract_version, sample_policy_version, eligibility_policy_version,
    contract_manifest, source_manifest, is_synthetic
  ) VALUES (
    p_league_id, p_season_id, p_build_key, generation, v_snapshot_id,
    p_metric_contract_version, p_sample_policy_version, p_eligibility_policy_version,
    p_contract_manifest, p_source_manifest, p_is_synthetic
  );

  snapshot_id := v_snapshot_id;
  RETURN NEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION app11_private.publish_snapshot(p_snapshot_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
  v_scope app11_private.snapshot_scopes%ROWTYPE;
  v_phase_count bigint;
  v_phase_unknown boolean;
  v_coverage_evidence_mismatch boolean;
BEGIN
  SELECT s.* INTO v_snapshot
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = p_snapshot_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_NOT_FOUND';
  END IF;
  IF v_snapshot.status = 'published' THEN
    RETURN true;
  END IF;
  IF v_snapshot.status <> 'building' THEN
    RETURN false;
  END IF;

  SELECT sc.* INTO v_scope
  FROM app11_private.snapshot_scopes sc
  WHERE sc.league_id = v_snapshot.league_id AND sc.season_id = v_snapshot.season_id
  FOR UPDATE;

  IF NOT v_snapshot.is_synthetic AND EXISTS (
    SELECT 1
    FROM app11_private.fixture_facts f
    WHERE f.snapshot_id = p_snapshot_id
      AND f.player_goal_coverage_basis = 'synthetic_explicit'
  ) THEN
    RAISE EXCEPTION 'APP11_SYNTHETIC_EVIDENCE_IN_REAL_SNAPSHOT';
  END IF;

  SELECT count(DISTINCT f.stage_id), coalesce(bool_or(
      NOT f.phase_metadata_verified OR f.stage_id IS NULL
    ), false)
    INTO v_phase_count, v_phase_unknown
  FROM app11_private.fixture_facts f
  WHERE f.snapshot_id = p_snapshot_id
    AND f.finalized
    AND f.goal_metric_eligibility = 'eligible';

  SELECT EXISTS (
    SELECT 1
    FROM app11_private.fixture_facts f
    WHERE f.snapshot_id = p_snapshot_id
      AND (
        (
          f.player_goal_coverage_basis <> 'unknown'
          AND f.player_goal_observations_expected IS DISTINCT FROM (
            SELECT count(*)
            FROM app11_private.player_goal_expected_observations e
            WHERE e.snapshot_id = f.snapshot_id AND e.fixture_id = f.fixture_id
          )
        )
        OR f.player_goal_observations_observed IS DISTINCT FROM (
          SELECT count(*)
          FROM app11_private.player_goal_contributions c
          WHERE c.snapshot_id = f.snapshot_id
            AND c.fixture_id = f.fixture_id
            AND c.personal_goals_verified
        )
        OR (
          f.player_goal_coverage_basis = 'unknown'
          AND EXISTS (
            SELECT 1 FROM app11_private.player_goal_expected_observations e
            WHERE e.snapshot_id = f.snapshot_id AND e.fixture_id = f.fixture_id
          )
        )
        OR (
          f.player_goal_coverage_basis <> 'unknown'
          AND EXISTS (
            SELECT 1
            FROM app11_private.player_goal_contributions c
            LEFT JOIN app11_private.player_goal_expected_observations e
              ON e.snapshot_id = c.snapshot_id
              AND e.fixture_id = c.fixture_id
              AND e.player_id = c.player_id
              AND e.team_id = c.team_id
            WHERE c.snapshot_id = f.snapshot_id
              AND c.fixture_id = f.fixture_id
              AND e.player_id IS NULL
          )
        )
        OR EXISTS (
          SELECT 1
          FROM app11_private.player_goal_expected_observations e
          WHERE e.snapshot_id = f.snapshot_id
            AND e.fixture_id = f.fixture_id
            AND e.team_id NOT IN (f.home_team_id, f.away_team_id)
        )
        OR EXISTS (
          SELECT 1
          FROM app11_private.player_goal_contributions c
          WHERE c.snapshot_id = f.snapshot_id
            AND c.fixture_id = f.fixture_id
            AND (
              c.team_id NOT IN (f.home_team_id, f.away_team_id)
              OR (c.appearance_verified AND c.appearance IS DISTINCT FROM true)
            )
        )
        OR (
          (NOT f.finalized OR f.goal_metric_eligibility IS DISTINCT FROM 'eligible')
          AND (
            EXISTS (
              SELECT 1 FROM app11_private.player_goal_expected_observations e
              WHERE e.snapshot_id = f.snapshot_id AND e.fixture_id = f.fixture_id
            )
            OR EXISTS (
              SELECT 1 FROM app11_private.player_goal_contributions c
              WHERE c.snapshot_id = f.snapshot_id AND c.fixture_id = f.fixture_id
            )
          )
        )
      )
  ) INTO v_coverage_evidence_mismatch;
  IF v_coverage_evidence_mismatch THEN
    RAISE EXCEPTION 'APP11_PLAYER_GOAL_COVERAGE_EVIDENCE_MISMATCH';
  END IF;

  IF v_snapshot.generation <= v_scope.current_generation THEN
    UPDATE app11_private.statistics_snapshots
    SET status = 'superseded', published_at = clock_timestamp()
    WHERE snapshot_id = p_snapshot_id;
    RETURN false;
  END IF;

  IF v_scope.current_snapshot_id IS NOT NULL THEN
    UPDATE app11_private.statistics_snapshots
    SET status = 'retained', retained_at = clock_timestamp()
    WHERE snapshot_id = v_scope.current_snapshot_id AND status = 'published';
  END IF;

  UPDATE app11_private.statistics_snapshots
  SET status = 'published',
      published_at = clock_timestamp(),
      phase_coverage = CASE
        WHEN v_phase_count = 0 OR v_phase_unknown THEN 'unknown'
        WHEN v_phase_count > 1 THEN 'multi_phase'
        ELSE 'single_phase'
      END
  WHERE snapshot_id = p_snapshot_id;

  UPDATE app11_private.snapshot_scopes
  SET current_snapshot_id = p_snapshot_id,
      current_generation = v_snapshot.generation
  WHERE league_id = v_snapshot.league_id AND season_id = v_snapshot.season_id;
  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION app11_private.register_snapshot_lease(
  p_snapshot_id uuid,
  p_lease_id uuid,
  p_expires_at timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_status text;
BEGIN
  IF p_lease_id IS NULL OR p_expires_at IS NULL OR p_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'APP11_LEASE_EXPIRY_MUST_BE_FUTURE';
  END IF;
  SELECT s.status INTO v_status
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = p_snapshot_id
  FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('published', 'retained') THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_NOT_AVAILABLE_FOR_LEASE';
  END IF;
  IF p_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'APP11_LEASE_EXPIRY_MUST_BE_FUTURE';
  END IF;
  INSERT INTO app11_private.snapshot_leases (lease_id, snapshot_id, expires_at)
  VALUES (p_lease_id, p_snapshot_id, p_expires_at)
  ON CONFLICT (lease_id) DO UPDATE
    SET snapshot_id = EXCLUDED.snapshot_id,
        expires_at = greatest(app11_private.snapshot_leases.expires_at, EXCLUDED.expires_at)
  WHERE app11_private.snapshot_leases.snapshot_id = EXCLUDED.snapshot_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_LEASE_ID_REUSED_FOR_ANOTHER_SNAPSHOT';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION app11_private.cleanup_retained_snapshots(p_before timestamptz)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_deleted integer;
  v_snapshot_id uuid;
BEGIN
  IF p_before IS NULL THEN
    RAISE EXCEPTION 'APP11_RETENTION_CUTOFF_REQUIRED';
  END IF;

  DELETE FROM app11_private.snapshot_leases l
  WHERE l.expires_at <= clock_timestamp();

  v_deleted := 0;
  FOR v_snapshot_id IN
    SELECT s.snapshot_id
    FROM app11_private.statistics_snapshots s
    WHERE s.status IN ('retained', 'superseded')
      AND CASE WHEN s.status = 'retained' THEN s.retained_at ELSE s.created_at END < p_before
    ORDER BY s.snapshot_id
    FOR UPDATE SKIP LOCKED
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM app11_private.snapshot_leases l
      WHERE l.snapshot_id = v_snapshot_id AND l.expires_at > clock_timestamp()
    ) THEN
      DELETE FROM app11_private.statistics_snapshots s
      WHERE s.snapshot_id = v_snapshot_id
        AND s.status IN ('retained', 'superseded');
      IF FOUND THEN v_deleted := v_deleted + 1; END IF;
    END IF;
  END LOOP;
  RETURN v_deleted;
END;
$function$;

CREATE OR REPLACE FUNCTION app11_private.normalize_search(p_value text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
  SELECT lower(public.unaccent(btrim(coalesce(p_value, ''))))
$function$;

-- Public RPCs must follow the repository's dedicated function-owner guard. Their
-- SECURITY INVOKER bodies still use the caller's table grants and RLS policies.
SET LOCAL ROLE winai_function_owner;
SET LOCAL check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_app11_player_goals_page(
  p_snapshot_id uuid,
  p_sample_policy_version text,
  p_measure text DEFAULT 'total',
  p_direction text DEFAULT 'desc',
  p_bucket text DEFAULT 'classified',
  p_team_id bigint DEFAULT NULL,
  p_role_id bigint DEFAULT NULL,
  p_search text DEFAULT NULL,
  p_page_size integer DEFAULT 50,
  p_cursor text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
  v_context jsonb;
  v_query_hash text;
  v_search text;
  v_min_observations integer;
  v_offset integer := 0;
  v_cursor jsonb;
  v_result jsonb;
  v_coverage text;
  v_coverage_complete boolean;
  v_coverage_evidence_known boolean;
  v_unverified_eligibility boolean;
  v_expected_observations bigint;
  v_observed_observations bigint;
  v_unavailable_reason text;
BEGIN
  IF p_measure IS NULL OR p_direction IS NULL OR p_bucket IS NULL OR p_page_size IS NULL
     OR p_measure NOT IN ('total', 'per_match', 'per90')
     OR p_direction NOT IN ('asc', 'desc')
     OR p_bucket NOT IN ('classified', 'provisional')
     OR p_page_size < 1 OR p_page_size > 200
     OR (p_team_id IS NOT NULL AND p_team_id <= 0)
     OR p_role_id IS NOT NULL THEN
    RAISE EXCEPTION 'APP11_INVALID_PLAYER_GOALS_QUERY';
  END IF;
  SELECT s.* INTO v_snapshot
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = p_snapshot_id
    AND s.status IN ('published', 'retained');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_UNAVAILABLE';
  END IF;
  IF v_snapshot.metric_contract_version <> 'goals-v1' THEN
    RAISE EXCEPTION 'APP11_METRIC_CONTRACT_VERSION_UNSUPPORTED';
  END IF;
  IF p_sample_policy_version IS NULL OR btrim(p_sample_policy_version) = ''
     OR v_snapshot.sample_policy_version <> p_sample_policy_version THEN
    RAISE EXCEPTION 'APP11_SAMPLE_POLICY_VERSION_MISMATCH';
  END IF;

  v_min_observations := (v_snapshot.contract_manifest #>> ARRAY[
    'sample_policy', 'player_goals', p_measure
  ])::integer;
  IF v_min_observations IS NULL OR v_min_observations < 1 THEN
    RAISE EXCEPTION 'APP11_SAMPLE_POLICY_NOT_DEFINED_FOR_MEASURE';
  END IF;

  v_search := app11_private.normalize_search(p_search);
  v_context := jsonb_build_object(
    'area', 'players',
    'metric', 'goals',
    'measure', p_measure,
    'direction', p_direction,
    'bucket', p_bucket,
    'team_id', p_team_id,
    'role_id', p_role_id,
    'venue', 'all',
    'search', v_search,
    'sample_policy_version', p_sample_policy_version,
    'minimum_observations', v_min_observations,
    'snapshot_id', p_snapshot_id,
    'page_size', p_page_size
  );
  v_query_hash := md5(v_context::text);

  IF p_cursor IS NOT NULL THEN
    BEGIN
      v_cursor := convert_from(decode(
        translate(p_cursor, '-_', '+/') || repeat('=', (4 - length(p_cursor) % 4) % 4),
        'base64'
      ), 'UTF8')::jsonb;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'APP11_INVALID_CURSOR';
    END;
    IF v_cursor->>'snapshot_id' IS DISTINCT FROM p_snapshot_id::text
       OR v_cursor->>'query_hash' IS DISTINCT FROM v_query_hash THEN
      RAISE EXCEPTION 'APP11_CURSOR_CONTEXT_MISMATCH';
    END IF;
    IF jsonb_typeof(v_cursor) IS DISTINCT FROM 'object'
       OR jsonb_typeof(v_cursor->'offset') IS DISTINCT FROM 'number'
       OR v_cursor->>'offset' IS NULL
       OR (v_cursor->>'offset') !~ '^(0|[1-9][0-9]*)$'
       OR length(v_cursor->>'offset') > 10
       OR (
         length(v_cursor->>'offset') = 10
         AND (v_cursor->>'offset') > '2147483647' COLLATE "C"
       ) THEN
      RAISE EXCEPTION 'APP11_INVALID_CURSOR';
    END IF;
    v_offset := (v_cursor->>'offset')::integer;
  END IF;

  SELECT
    coalesce(bool_and(
      f.goal_metric_eligibility = 'eligible'
      AND f.player_goal_coverage_basis <> 'unknown'
      AND f.player_goal_observations_expected IS NOT NULL
    ), false),
    coalesce(sum(CASE
      WHEN f.goal_metric_eligibility = 'eligible'
       AND f.player_goal_coverage_basis <> 'unknown'
      THEN CASE WHEN p_team_id IS NULL THEN f.player_goal_observations_expected
        ELSE (
          SELECT count(*)
          FROM app11_private.player_goal_expected_observations e
          WHERE e.snapshot_id = f.snapshot_id
            AND e.fixture_id = f.fixture_id
            AND e.team_id = p_team_id
        )
      END
      ELSE 0
    END), 0),
    coalesce(sum(CASE WHEN f.goal_metric_eligibility = 'eligible' THEN
      CASE WHEN p_team_id IS NULL THEN f.player_goal_observations_observed
        ELSE (
          SELECT count(*)
          FROM app11_private.player_goal_contributions c
          WHERE c.snapshot_id = f.snapshot_id
            AND c.fixture_id = f.fixture_id
            AND c.team_id = p_team_id
            AND c.personal_goals_verified
        )
      END
      ELSE 0
    END), 0),
    coalesce(bool_or(f.goal_metric_eligibility = 'unverified'), false)
  INTO v_coverage_evidence_known, v_expected_observations,
       v_observed_observations, v_unverified_eligibility
  FROM app11_private.fixture_facts f
  WHERE f.snapshot_id = p_snapshot_id
    AND f.finalized
    AND f.goal_metric_eligibility IN ('eligible', 'unverified')
    AND (p_team_id IS NULL OR p_team_id IN (f.home_team_id, f.away_team_id));

  v_coverage := CASE
    WHEN NOT v_coverage_evidence_known THEN 'unknown'
    WHEN v_observed_observations = v_expected_observations THEN 'complete'
    WHEN v_observed_observations = 0 THEN 'missing'
    ELSE 'partial'
  END;
  v_coverage_complete := v_coverage = 'complete';

  IF v_coverage_complete IS DISTINCT FROM true OR v_snapshot.phase_coverage = 'unknown'
     OR v_unverified_eligibility THEN
    v_coverage := CASE WHEN v_coverage = 'partial' THEN 'partial' ELSE 'unavailable' END;
    v_unavailable_reason := CASE
      WHEN v_unverified_eligibility THEN 'player_goal_eligibility_unverified'
      WHEN v_snapshot.phase_coverage = 'unknown' THEN 'phase_metadata_unverified'
      WHEN v_coverage = 'partial' THEN 'player_goal_coverage_partial'
      ELSE 'player_goal_coverage_unverified'
    END;
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', v_coverage,
      'reason', v_unavailable_reason,
      'items', '[]'::jsonb,
      'total_matching', 0,
      'classified_count', 0,
      'provisional_count', 0,
      'podium', '[]'::jsonb,
      'coverage', jsonb_build_object(
        'basis_known', v_coverage_evidence_known AND NOT v_unverified_eligibility,
        'expected_observations', CASE WHEN v_coverage_evidence_known AND NOT v_unverified_eligibility
          THEN v_expected_observations ELSE NULL END,
        'observed_observations', v_observed_observations,
        'missing_observations', CASE WHEN v_coverage_evidence_known AND NOT v_unverified_eligibility
          THEN greatest(v_expected_observations - v_observed_observations, 0) ELSE NULL END
      ),
      'next_cursor', NULL
    );
  END IF;

  WITH filtered_contributions AS MATERIALIZED (
    SELECT c.*
    FROM app11_private.player_goal_contributions c
    JOIN app11_private.fixture_facts f
      ON f.snapshot_id = c.snapshot_id AND f.fixture_id = c.fixture_id
    WHERE c.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND (p_team_id IS NULL OR c.team_id = p_team_id)
  ), filtered_expected AS MATERIALIZED (
    SELECT e.*
    FROM app11_private.player_goal_expected_observations e
    JOIN app11_private.fixture_facts f
      ON f.snapshot_id = e.snapshot_id AND f.fixture_id = e.fixture_id
    WHERE e.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND (p_team_id IS NULL OR e.team_id = p_team_id)
  ), club_aggregates AS (
    SELECT
      e.player_id,
      e.team_id,
      min(e.team_name COLLATE "C") AS team_name,
      min(c.team_logo_url COLLATE "C") AS team_logo_url,
      coalesce(sum(c.personal_goals) FILTER (WHERE c.personal_goals_verified), 0) AS goals,
      count(c.player_id) FILTER (WHERE c.personal_goals_verified) AS observed_goal_matches,
      count(*) AS expected_goal_observations,
      count(*) AS appearances
    FROM filtered_expected e
    LEFT JOIN filtered_contributions c
      ON c.snapshot_id = e.snapshot_id
      AND c.fixture_id = e.fixture_id
      AND c.player_id = e.player_id
      AND c.team_id = e.team_id
    GROUP BY e.player_id, e.team_id
  ), club_contributions AS (
    SELECT
      ca.player_id,
      jsonb_agg(jsonb_build_object(
        'team_id', ca.team_id,
        'team_name', ca.team_name,
        'team_logo_url', ca.team_logo_url,
        'goals', ca.goals,
        'observed_goal_matches', ca.observed_goal_matches,
        'expected_goal_observations', ca.expected_goal_observations,
        'appearances', ca.appearances
      ) ORDER BY app11_private.normalize_search(ca.team_name) COLLATE "C", ca.team_id) AS value
    FROM club_aggregates ca
    GROUP BY ca.player_id
  ), aggregated AS (
    SELECT
      e.player_id,
      coalesce(min(c.player_name COLLATE "C"), e.player_id::text) AS player_name,
      min(c.player_photo_url COLLATE "C") AS player_photo_url,
      coalesce(sum(c.personal_goals) FILTER (WHERE c.personal_goals_verified), 0) AS total_goals,
      count(c.player_id) FILTER (WHERE c.personal_goals_verified) AS observed_goal_matches,
      count(*) AS eligible_appearances,
      sum(c.minutes) FILTER (WHERE c.minutes_verified) AS observed_minutes,
      count(c.player_id) FILTER (WHERE c.minutes_verified) AS observed_minutes_matches
    FROM filtered_expected e
    LEFT JOIN filtered_contributions c
      ON c.snapshot_id = e.snapshot_id
      AND c.fixture_id = e.fixture_id
      AND c.player_id = e.player_id
      AND c.team_id = e.team_id
    GROUP BY e.player_id
  ), aggregated_with_clubs AS (
    SELECT a.*, cc.value AS club_contributions
    FROM aggregated a
    JOIN club_contributions cc USING (player_id)
  ), valued AS (
    SELECT a.*,
      CASE p_measure
        WHEN 'total' THEN a.total_goals::numeric
        WHEN 'per_match' THEN CASE WHEN a.observed_goal_matches > 0
          THEN a.total_goals::numeric / a.observed_goal_matches ELSE NULL END
        WHEN 'per90' THEN CASE
          WHEN a.observed_goal_matches > 0
            AND a.observed_minutes_matches = a.observed_goal_matches
            AND a.observed_minutes > 0
          THEN 90::numeric * a.total_goals::numeric / a.observed_minutes
          ELSE NULL END
      END AS canonical_value
    FROM aggregated_with_clubs a
  ), classified AS (
    SELECT v.*,
      CASE WHEN v.observed_goal_matches >= v_min_observations
        THEN 'classified' ELSE 'provisional' END AS sample_class
    FROM valued v
    WHERE v.canonical_value IS NOT NULL
  ), bucketed AS (
    SELECT * FROM classified c WHERE c.sample_class = p_bucket
  ), ranked AS (
    SELECT b.*,
      CASE WHEN p_bucket = 'classified' THEN rank() OVER (
        ORDER BY
          CASE WHEN p_direction = 'desc' THEN b.canonical_value END DESC,
          CASE WHEN p_direction = 'asc' THEN b.canonical_value END ASC
      )::integer ELSE NULL END AS global_rank
    FROM bucketed b
  ), searched AS (
    SELECT r.* FROM ranked r
    WHERE v_search = '' OR strpos(app11_private.normalize_search(r.player_name), v_search) > 0
  ), page AS (
    SELECT * FROM searched
    ORDER BY
      CASE WHEN p_direction = 'desc' THEN canonical_value END DESC,
      CASE WHEN p_direction = 'asc' THEN canonical_value END ASC,
      app11_private.normalize_search(player_name) COLLATE "C" ASC,
      player_id ASC
    OFFSET v_offset LIMIT p_page_size
  ), counts AS (
    SELECT
      (SELECT count(*) FROM searched) AS total_matching,
      (SELECT count(*) FROM classified WHERE sample_class = 'classified') AS classified_count,
      (SELECT count(*) FROM classified WHERE sample_class = 'provisional') AS provisional_count,
      (SELECT count(*) FROM valued WHERE canonical_value IS NULL) AS unavailable_count,
      (SELECT coalesce(bool_and(canonical_value = 0), false)
       FROM classified WHERE sample_class = 'classified') AS all_zero
  ), podium AS (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'rank', p.global_rank,
      'participants', p.participants
    ) ORDER BY p.global_rank), '[]'::jsonb) AS value
    FROM (
      SELECT global_rank, jsonb_agg(jsonb_build_object(
        'player_id', player_id,
        'player_name', player_name,
        'player_photo_url', player_photo_url,
        'value', canonical_value
      ) ORDER BY app11_private.normalize_search(player_name) COLLATE "C", player_id) AS participants
      FROM ranked
      WHERE p_bucket = 'classified' AND global_rank <= 3
      GROUP BY global_rank
    ) p
  ), items AS (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'player_id', player_id,
      'player_name', player_name,
      'player_photo_url', player_photo_url,
      'value', canonical_value,
      'total_goals', total_goals,
      'observed_goal_matches', observed_goal_matches,
      'eligible_appearances', eligible_appearances,
      'observed_minutes', observed_minutes,
      'sample_class', sample_class,
      'rank', global_rank,
      'club_contributions', club_contributions
    ) ORDER BY
      CASE WHEN p_direction = 'desc' THEN canonical_value END DESC,
      CASE WHEN p_direction = 'asc' THEN canonical_value END ASC,
      app11_private.normalize_search(player_name) COLLATE "C", player_id), '[]'::jsonb) AS value
    FROM page
  )
  SELECT jsonb_build_object(
    'snapshot_id', p_snapshot_id,
    'availability', 'ready',
    'measure', p_measure,
    'direction', p_direction,
    'total_matching', counts.total_matching,
    'classified_count', counts.classified_count,
    'provisional_count', counts.provisional_count,
    'unavailable_count', counts.unavailable_count,
    'coverage', jsonb_build_object(
      'basis_known', v_coverage_evidence_known AND NOT v_unverified_eligibility,
      'expected_observations', v_expected_observations,
      'observed_observations', v_observed_observations,
      'missing_observations', greatest(v_expected_observations - v_observed_observations, 0)
    ),
    'podium_suppressed_reason', CASE WHEN counts.all_zero THEN 'all_values_zero' ELSE NULL END,
    'podium', CASE WHEN counts.all_zero THEN '[]'::jsonb ELSE podium.value END,
    'items', items.value,
    'next_cursor', CASE WHEN v_offset + jsonb_array_length(items.value) < counts.total_matching THEN
      rtrim(translate(replace(encode(convert_to(jsonb_build_object(
        'snapshot_id', p_snapshot_id,
        'query_hash', v_query_hash,
        'offset', v_offset + jsonb_array_length(items.value)
      )::text, 'UTF8'), 'base64'), E'\n', ''), '+/', '-_'), '=')
      ELSE NULL END
  ) INTO v_result
  FROM counts CROSS JOIN podium CROSS JOIN items;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_app11_player_goals_page(uuid, text, text, text, text, bigint, bigint, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app11_player_goals_page(uuid, text, text, text, text, bigint, bigint, text, integer, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_app11_team_goals_ranking(
  p_snapshot_id uuid,
  p_measure text DEFAULT 'total',
  p_direction text DEFAULT 'desc',
  p_venue text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_snapshot app11_private.statistics_snapshots%ROWTYPE;
  v_comparable boolean;
  v_unverified_eligibility boolean;
  v_result jsonb;
BEGIN
  IF p_measure IS NULL OR p_direction IS NULL OR p_venue IS NULL
     OR p_measure NOT IN ('total', 'per_match')
     OR p_direction NOT IN ('asc', 'desc')
     OR p_venue NOT IN ('all', 'home', 'away') THEN
    RAISE EXCEPTION 'APP11_INVALID_TEAM_GOALS_QUERY';
  END IF;
  SELECT s.* INTO v_snapshot
  FROM app11_private.statistics_snapshots s
  WHERE s.snapshot_id = p_snapshot_id AND s.status IN ('published', 'retained');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APP11_SNAPSHOT_UNAVAILABLE';
  END IF;
  IF v_snapshot.metric_contract_version <> 'goals-v1' THEN
    RAISE EXCEPTION 'APP11_METRIC_CONTRACT_VERSION_UNSUPPORTED';
  END IF;
  IF v_snapshot.phase_coverage = 'unknown' THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'partial',
      'comparable', false,
      'reason', 'phase_coverage_unverified',
      'items', '[]'::jsonb
    );
  END IF;

  WITH selected AS (
    SELECT f.*, team.team_id, team.team_name, team.is_home,
      CASE WHEN team.is_home THEN f.home_goals ELSE f.away_goals END AS goals_for,
      CASE WHEN team.is_home THEN f.away_goals ELSE f.home_goals END AS goals_against
    FROM app11_private.fixture_facts f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.home_team_name, true),
      (f.away_team_id, f.away_team_name, false)
    ) AS team(team_id, team_name, is_home)
    WHERE f.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND (p_venue = 'all' OR (p_venue = 'home' AND team.is_home) OR (p_venue = 'away' AND NOT team.is_home))
  ), aggregated AS (
    SELECT
      team_id,
      min(team_name COLLATE "C") AS team_name,
      count(*) FILTER (WHERE goal_metric_eligibility = 'eligible') AS eligible_fixtures,
      count(*) FILTER (
        WHERE goal_metric_eligibility = 'eligible'
          AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
      ) AS observed_fixtures,
      sum(goals_for) FILTER (
        WHERE goal_metric_eligibility = 'eligible'
          AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
      ) AS total_goals_for,
      sum(goals_against) FILTER (
        WHERE goal_metric_eligibility = 'eligible'
          AND team_goal_source = 'played_score'
          AND goals_for IS NOT NULL AND goals_against IS NOT NULL
      ) AS total_goals_against
    FROM selected
    GROUP BY team_id
  )
  SELECT coalesce(bool_and(a.observed_fixtures = a.eligible_fixtures), false)
    INTO v_comparable
  FROM aggregated a;

  SELECT EXISTS (
    SELECT 1 FROM app11_private.fixture_facts f
    WHERE f.snapshot_id = p_snapshot_id AND f.finalized
      AND (
        f.goal_metric_eligibility = 'unverified'
        OR (f.goal_metric_eligibility = 'eligible' AND f.team_goal_source = 'administrative_only')
      )
  ) INTO v_unverified_eligibility;
  v_comparable := coalesce(v_comparable, false) AND NOT coalesce(v_unverified_eligibility, false);

  IF NOT v_comparable THEN
    RETURN jsonb_build_object(
      'snapshot_id', p_snapshot_id,
      'availability', 'partial',
      'comparable', false,
      'reason', 'missing_or_unverified_goal_observations',
      'items', '[]'::jsonb
    );
  END IF;

  WITH selected AS (
    SELECT f.*, team.team_id, team.team_name, team.is_home,
      CASE WHEN team.is_home THEN f.home_goals ELSE f.away_goals END AS goals_for,
      CASE WHEN team.is_home THEN f.away_goals ELSE f.home_goals END AS goals_against
    FROM app11_private.fixture_facts f
    CROSS JOIN LATERAL (VALUES
      (f.home_team_id, f.home_team_name, true),
      (f.away_team_id, f.away_team_name, false)
    ) AS team(team_id, team_name, is_home)
    WHERE f.snapshot_id = p_snapshot_id
      AND f.finalized
      AND f.goal_metric_eligibility = 'eligible'
      AND (p_venue = 'all' OR (p_venue = 'home' AND team.is_home) OR (p_venue = 'away' AND NOT team.is_home))
  ), aggregated AS (
    SELECT team_id, min(team_name COLLATE "C") AS team_name,
      count(*) AS eligible_fixtures,
      count(*) FILTER (WHERE team_goal_source = 'played_score' AND goals_for IS NOT NULL) AS observed_fixtures,
      sum(goals_for) AS total_goals_for,
      sum(goals_against) AS total_goals_against
    FROM selected GROUP BY team_id
  ), valued AS (
    SELECT a.*,
      CASE WHEN p_measure = 'total' THEN a.total_goals_for::numeric
        ELSE a.total_goals_for::numeric / nullif(a.observed_fixtures, 0) END AS canonical_value
    FROM aggregated a
  ), ranked AS (
    SELECT v.*, rank() OVER (
      ORDER BY
        CASE WHEN p_direction = 'desc' THEN v.canonical_value END DESC,
        CASE WHEN p_direction = 'asc' THEN v.canonical_value END ASC
    )::integer AS global_rank
    FROM valued v
  )
  SELECT jsonb_build_object(
    'snapshot_id', p_snapshot_id,
    'availability', 'ready',
    'comparable', true,
    'measure', p_measure,
    'direction', p_direction,
    'venue', p_venue,
    'items', coalesce(jsonb_agg(jsonb_build_object(
      'team_id', team_id,
      'team_name', team_name,
      'total_goals_for', total_goals_for,
      'total_goals_against', total_goals_against,
      'eligible_fixtures', eligible_fixtures,
      'observed_fixtures', observed_fixtures,
      'value', canonical_value,
      'rank', global_rank
    ) ORDER BY
      CASE WHEN p_direction = 'desc' THEN canonical_value END DESC,
      CASE WHEN p_direction = 'asc' THEN canonical_value END ASC,
      app11_private.normalize_search(team_name) COLLATE "C", team_id), '[]'::jsonb)
  ) INTO v_result
  FROM ranked;
  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app11_team_goals_ranking(uuid, text, text, text) TO anon, authenticated, service_role;

RESET ROLE;

REVOKE ALL ON FUNCTION app11_private.prevent_snapshot_fact_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.validate_player_goal_participant() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.enforce_snapshot_lifecycle() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.enforce_snapshot_scope_lifecycle() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app11_private.begin_snapshot(bigint, bigint, uuid, text, text, text, jsonb, jsonb, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.publish_snapshot(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.register_snapshot_lease(uuid, uuid, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.cleanup_retained_snapshots(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app11_private.normalize_search(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app11_private.begin_snapshot(bigint, bigint, uuid, text, text, text, jsonb, jsonb, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION app11_private.publish_snapshot(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION app11_private.register_snapshot_lease(uuid, uuid, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION app11_private.cleanup_retained_snapshots(timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION app11_private.normalize_search(text) TO anon, authenticated, service_role;

COMMIT;
