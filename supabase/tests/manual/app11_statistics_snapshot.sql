-- Manual local contract test for the APP-11 goals prototype.
-- Run only against a local Supabase database; final ROLLBACK leaves no data.
-- Team-goal calculations run through the private shared helper as its owner;
-- the public RPC is separately checked to reject synthetic snapshots.
BEGIN;

SET LOCAL ROLE service_role;

DO $test$
DECLARE
  v_snapshot uuid;
  v_t09 uuid;
  v_bad uuid;
  v_eligibility_unknown uuid;
  v_admin_eligible uuid;
  v_stale uuid;
  v_latest uuid;
  v_move_target uuid;
  v_partial uuid;
  v_unknown uuid;
  v_phase_unknown uuid;
  v_empty uuid;
  v_goal_only uuid;
  v_generation bigint;
  v_published boolean;
  v_rejected boolean;
  v_expires_at timestamptz;
  v_row jsonb;
BEGIN
  v_rejected := false;
  BEGIN
    PERFORM app11_private.begin_snapshot(
      98110001, 98110002, '00000000-0000-4000-8000-000000000010',
      'goals-v1', 'synthetic-v1', 'finality-v1',
      '{"metric_availability":{"player_goals":{"status":"ready","certification":"certified","reason":null}}}'::jsonb,
      '{"provider":"synthetic"}'::jsonb, true
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_INVALID_PLAYER_GOALS_SAMPLE_POLICY';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'incomplete sample-policy manifest was accepted'; END IF;

  SELECT b.snapshot_id INTO v_goal_only
  FROM app11_private.begin_snapshot(
    98110005, 98110006, '00000000-0000-4000-8000-000000000015',
    'goals-v1', 'team-goals-per-match-min3-pct20-v1', 'finality-v1',
    '{"metric_availability":{"team_goals_for":{"status":"ready","certification":"certified","reason":null},"team_goals_against":{"status":"ready","certification":"certified","reason":null},"player_goals":{"status":"uncertified","certification":"uncertified","reason":"source_not_certified"}},"sample_policy":{"team_goals":{"per_match":{"version":"team-goals-per-match-min3-pct20-v1","minimum_observations":3,"progress_coefficient_numerator":1,"progress_coefficient_denominator":5}}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"goal-only-without-player-policy"}'::jsonb,
    true
  ) AS b;
  IF v_goal_only IS NULL THEN RAISE EXCEPTION 'goal-only snapshot without player thresholds was rejected'; END IF;

  v_rejected := false;
  BEGIN
    PERFORM app11_private.begin_snapshot(
      98110001, 98110002, '00000000-0000-4000-8000-000000000009',
      'goals-v1', 'synthetic-v1', 'finality-v1',
      '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
      '{"provider":"synthetic"}'::jsonb, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_INVALID_SNAPSHOT_SCOPE';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'NULL synthetic flag was accepted'; END IF;

  SELECT b.snapshot_id, b.generation INTO v_snapshot, v_generation
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000011',
    'goals-v1', 'team-goals-per-match-min3-pct20-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2},"team_goals":{"per_match":{"version":"team-goals-per-match-min3-pct20-v1","minimum_observations":3,"progress_coefficient_numerator":1,"progress_coefficient_denominator":5}}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"app11-goals-v1","team_goal_schedule":{"verified":true,"team_population_verified":true,"scheduled_eligible_fixtures":2,"completed_eligible_fixtures":2,"team_count":3,"teams":[{"team_id":98112001,"team_name":"Alpha"},{"team_id":98112002,"team_name":"Beta"},{"team_id":98112003,"team_name":"Gamma"}]}}'::jsonb,
    true
  ) AS b;
  IF v_generation <> 1 THEN RAISE EXCEPTION 'expected first generation'; END IF;

  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES
    (v_snapshot, 98111001, true, 'stage-A', true, 98112001, 'Alpha', 98112002, 'Beta',
      'eligible', 'played_score', 3, 1, 'validated_player_appearance_set', 4, 4),
    (v_snapshot, 98111002, true, 'stage-B', true, 98112002, 'Beta', 98112003, 'Gamma',
      'eligible', 'played_score', 2, 1, 'validated_player_appearance_set', 4, 4),
    (v_snapshot, 98111003, true, NULL, false, 98112991, 'Awarded A', 98112992, 'Awarded B',
      'excluded', 'administrative_only', 9, 0, 'unknown', NULL, 0);

  INSERT INTO app11_private.player_goal_expected_observations
    (snapshot_id, fixture_id, player_id, team_id, team_name)
  VALUES
    (v_snapshot, 98111001, 98113001, 98112001, 'Alpha'),
    (v_snapshot, 98111001, 98113002, 98112002, 'Beta'),
    (v_snapshot, 98111001, 98113003, 98112001, 'Alpha'),
    (v_snapshot, 98111001, 98113004, 98112002, 'Beta'),
    (v_snapshot, 98111002, 98113001, 98112003, 'Gamma'),
    (v_snapshot, 98111002, 98113002, 98112002, 'Beta'),
    (v_snapshot, 98111002, 98113003, 98112002, 'Beta'),
    (v_snapshot, 98111002, 98113004, 98112002, 'Beta');

  INSERT INTO app11_private.player_goal_contributions (
    snapshot_id, fixture_id, player_id, player_name, team_id, team_name,
    personal_goals, personal_goals_verified, own_goals, own_goals_verified, appearance, appearance_verified,
    minutes, minutes_verified
  ) VALUES
    (v_snapshot, 98111001, 98113001, 'Álvaro', 98112001, 'Alpha', 2, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111001, 98113002, 'Zero', 98112002, 'Beta', 0, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111001, 98113003, 'Álvaro', 98112001, 'Alpha', 1, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111001, 98113004, 'Autogol', 98112002, 'Beta', 1, true, 1, true, true, true, 90, true),
    (v_snapshot, 98111002, 98113001, 'Álvaro', 98112003, 'Gamma', 1, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111002, 98113002, 'Zero', 98112002, 'Beta', 0, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111002, 98113003, 'Álvaro', 98112002, 'Beta', 2, true, 0, true, true, true, 90, true),
    (v_snapshot, 98111002, 98113004, 'Autogol', 98112002, 'Beta', 0, true, 0, true, true, true, 90, true);

  IF NOT app11_private.publish_snapshot(v_snapshot) THEN RAISE EXCEPTION 'main snapshot publish failed'; END IF;
  PERFORM set_config('app11.test_snapshot_id', v_snapshot::text, true);

  SELECT b.snapshot_id INTO v_t09
  FROM app11_private.begin_snapshot(
    98110003, 98110004, '00000000-0000-4000-8000-000000000024',
    'goals-v1', 'team-goals-per-match-min3-pct20-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2},"team_goals":{"per_match":{"version":"team-goals-per-match-min3-pct20-v1","minimum_observations":3,"progress_coefficient_numerator":1,"progress_coefficient_denominator":5}}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"t09-partial-team-goals","team_goal_schedule":{"verified":true,"team_population_verified":true,"scheduled_eligible_fixtures":4,"completed_eligible_fixtures":4,"team_count":5,"teams":[{"team_id":98112101,"team_name":"T09 Team"},{"team_id":98112102,"team_name":"T09 Opponent 1"},{"team_id":98112103,"team_name":"T09 Opponent 2"},{"team_id":98112104,"team_name":"T09 Opponent 3"},{"team_id":98112105,"team_name":"T09 Opponent 4"}]}}'::jsonb,
    true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES
    (v_t09, 98111020, true, 'stage-A', true, 98112101, 'T09 Team', 98112102, 'T09 Opponent 1',
      'eligible', 'played_score', 12, 0, 'unknown', NULL, 0),
    (v_t09, 98111021, true, 'stage-A', true, 98112101, 'T09 Team', 98112103, 'T09 Opponent 2',
      'eligible', 'played_score', 10, 0, 'unknown', NULL, 0),
    (v_t09, 98111022, true, 'stage-A', true, 98112101, 'T09 Team', 98112104, 'T09 Opponent 3',
      'eligible', 'missing', NULL, NULL, 'unknown', NULL, 0),
    (v_t09, 98111023, true, 'stage-A', true, 98112101, 'T09 Team', 98112105, 'T09 Opponent 4',
      'eligible', 'played_score', 14, 0, 'unknown', NULL, 0);
  IF NOT app11_private.publish_snapshot(v_t09) THEN RAISE EXCEPTION 'T09 snapshot publish failed'; END IF;
  PERFORM set_config('app11.test_t09_snapshot_id', v_t09::text, true);

  -- Expected population has a verified missing player; a count-only match must not publish.
  SELECT b.snapshot_id INTO v_bad
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000012',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"invalid-identity"}'::jsonb,
    true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_bad, 98111004, true, 'stage-A', true, 98112011, 'Bad A', 98112012, 'Bad B',
    'eligible', 'played_score', 1, 0, 'validated_player_appearance_set', 1, 1);
  INSERT INTO app11_private.player_goal_expected_observations
    (snapshot_id, fixture_id, player_id, team_id, team_name)
  VALUES (v_bad, 98111004, 98113011, 98112011, 'Bad A');
  INSERT INTO app11_private.player_goal_contributions (
    snapshot_id, fixture_id, player_id, player_name, team_id, team_name,
    personal_goals, personal_goals_verified, own_goals, own_goals_verified, appearance, appearance_verified,
    minutes, minutes_verified
  ) VALUES (v_bad, 98111004, 98113012, 'Outside population', 98112011, 'Bad A', 1, true, 0, true, true, true, 90, true);
  v_rejected := false;
  BEGIN
    INSERT INTO app11_private.player_goal_contributions (
      snapshot_id, fixture_id, player_id, player_name, team_id, team_name,
      personal_goals, personal_goals_verified, own_goals, own_goals_verified,
      appearance, appearance_verified, minutes, minutes_verified
    ) VALUES (v_bad, 98111004, 98113013, 'Contradictory appearance', 98112011, 'Bad A',
      0, true, 0, true, false, true, 90, true);
  EXCEPTION WHEN check_violation THEN
    v_rejected := true;
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'verified false appearance contradicted expected population'; END IF;
  v_rejected := false;
  BEGIN
    PERFORM app11_private.publish_snapshot(v_bad);
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_PLAYER_GOAL_COVERAGE_EVIDENCE_MISMATCH';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'contribution outside expected identities was not rejected'; END IF;
  UPDATE app11_private.player_goal_contributions
  SET player_id = 98113011
  WHERE snapshot_id = v_bad AND fixture_id = 98111004 AND player_id = 98113012;
  UPDATE app11_private.fixture_facts
  SET home_team_id = 98112013, home_team_name = 'Changed home team'
  WHERE snapshot_id = v_bad AND fixture_id = 98111004;
  v_rejected := false;
  BEGIN
    PERFORM app11_private.publish_snapshot(v_bad);
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_PLAYER_GOAL_COVERAGE_EVIDENCE_MISMATCH';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'post-insert fixture mutation escaped publish validation'; END IF;
  UPDATE app11_private.fixture_facts
  SET home_team_id = 98112011, home_team_name = 'Bad A'
  WHERE snapshot_id = v_bad AND fixture_id = 98111004;
  UPDATE app11_private.player_goal_contributions
  SET player_id = 98113012
  WHERE snapshot_id = v_bad AND fixture_id = 98111004 AND player_id = 98113011;
  IF (SELECT status FROM app11_private.statistics_snapshots WHERE snapshot_id = v_bad) <> 'building'
     OR (SELECT current_snapshot_id FROM app11_private.snapshot_scopes WHERE league_id = 98110001 AND season_id = 98110002) <> v_snapshot THEN
    RAISE EXCEPTION 'failed publication changed the current snapshot';
  END IF;

  -- A later generation publishes first; both older builds become superseded on retry.
  SELECT b.snapshot_id, b.generation INTO v_stale, v_generation
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000013',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"out-of-order-stale"}'::jsonb, true
  ) AS b;
  SELECT b.snapshot_id INTO v_latest
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000014',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"out-of-order-latest"}'::jsonb, true
  ) AS b;
  IF NOT app11_private.publish_snapshot(v_latest) THEN RAISE EXCEPTION 'latest snapshot publish failed'; END IF;
  IF app11_private.publish_snapshot(v_stale) THEN RAISE EXCEPTION 'older generation replaced latest'; END IF;
  UPDATE app11_private.player_goal_contributions
  SET player_id = 98113011
  WHERE snapshot_id = v_bad AND fixture_id = 98111004 AND player_id = 98113012;
  IF app11_private.publish_snapshot(v_bad) THEN RAISE EXCEPTION 'older corrected build replaced latest'; END IF;
  PERFORM set_config('app11.test_stale_snapshot_id', v_stale::text, true);

  -- The synthetic basis cannot certify a snapshot marked as real.
  SELECT b.snapshot_id INTO v_bad
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000015',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"basis-guard"}'::jsonb, false
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_bad, 98111005, true, 'stage-A', true, 98112021, 'Guard A', 98112022, 'Guard B',
    'eligible', 'played_score', 0, 0, 'synthetic_explicit', 0, 0);
  v_rejected := false;
  BEGIN
    PERFORM app11_private.publish_snapshot(v_bad);
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SYNTHETIC_EVIDENCE_IN_REAL_SNAPSHOT';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'synthetic basis was allowed in a real snapshot'; END IF;

  -- Partial, unknown and verified-empty populations exercise NULL/zero/absent cases.
  SELECT b.snapshot_id INTO v_partial
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000016',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"coverage-partial"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_partial, 98111006, true, 'stage-A', true, 98112031, 'Partial A', 98112032, 'Partial B',
    'eligible', 'played_score', 1, 0, 'validated_player_appearance_set', 4, 2);
  INSERT INTO app11_private.player_goal_expected_observations
    (snapshot_id, fixture_id, player_id, team_id, team_name)
  VALUES
    (v_partial, 98111006, 98113031, 98112031, 'Partial A'),
    (v_partial, 98111006, 98113032, 98112032, 'Partial B'),
    (v_partial, 98111006, 98113033, 98112031, 'Partial A'),
    (v_partial, 98111006, 98113034, 98112032, 'Partial B');
  INSERT INTO app11_private.player_goal_contributions (
    snapshot_id, fixture_id, player_id, player_name, team_id, team_name,
    personal_goals, personal_goals_verified, own_goals, own_goals_verified, appearance, appearance_verified,
    minutes, minutes_verified
  ) VALUES
    (v_partial, 98111006, 98113031, 'Observed', 98112031, 'Partial A', 1, true, 0, true, true, true, 90, true),
    (v_partial, 98111006, 98113032, 'Null goal', 98112032, 'Partial B', NULL, false, NULL, false, true, true, NULL, false),
    (v_partial, 98111006, 98113033, 'Verified zero', 98112031, 'Partial A', 0, true, 0, true, true, true, 90, true);
  IF NOT app11_private.publish_snapshot(v_partial) THEN RAISE EXCEPTION 'partial snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_partial_snapshot_id', v_partial::text, true);

  SELECT b.snapshot_id INTO v_unknown
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000017',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"coverage-unknown"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_unknown, 98111007, true, 'stage-A', true, 98112041, 'Unknown A', 98112042, 'Unknown B',
    'eligible', 'played_score', 1, 0, 'unknown', NULL, 0);
  IF NOT app11_private.publish_snapshot(v_unknown) THEN RAISE EXCEPTION 'unknown-coverage snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_unknown_snapshot_id', v_unknown::text, true);

  SELECT b.snapshot_id INTO v_eligibility_unknown
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000022',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"eligibility-unverified"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_eligibility_unknown, 98111010, true, 'stage-A', true, 98112071, 'Eligibility A', 98112072, 'Eligibility B',
    'unverified', 'unverified', NULL, NULL, 'unknown', NULL, 0);
  IF NOT app11_private.publish_snapshot(v_eligibility_unknown) THEN RAISE EXCEPTION 'unverified-eligibility snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_eligibility_unknown_snapshot_id', v_eligibility_unknown::text, true);

  SELECT b.snapshot_id INTO v_admin_eligible
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000023',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
     '{"provider":"synthetic","fixture_set":"admin-eligible","team_goal_schedule":{"verified":true,"team_population_verified":true,"scheduled_eligible_fixtures":1,"completed_eligible_fixtures":1,"team_count":2,"teams":[{"team_id":98112081,"team_name":"Admin A"},{"team_id":98112082,"team_name":"Admin B"}]}}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_admin_eligible, 98111011, true, 'stage-A', true, 98112081, 'Admin A', 98112082, 'Admin B',
    'eligible', 'administrative_only', 3, 0, 'unknown', NULL, 0);
  IF NOT app11_private.publish_snapshot(v_admin_eligible) THEN RAISE EXCEPTION 'admin-only snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_admin_eligible_snapshot_id', v_admin_eligible::text, true);

  SELECT b.snapshot_id INTO v_phase_unknown
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000018',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"phase-unknown"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_phase_unknown, 98111008, true, NULL, false, 98112051, 'Phase A', 98112052, 'Phase B',
    'eligible', 'played_score', 1, 0, 'unknown', NULL, 0);
  IF NOT app11_private.publish_snapshot(v_phase_unknown) THEN RAISE EXCEPTION 'phase-unknown snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_phase_unknown_snapshot_id', v_phase_unknown::text, true);

  SELECT b.snapshot_id INTO v_empty
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000019',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"verified-empty"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_empty, 98111009, true, 'stage-A', true, 98112061, 'Empty A', 98112062, 'Empty B',
    'eligible', 'played_score', 0, 0, 'validated_player_appearance_set', 0, 0);
  IF NOT app11_private.publish_snapshot(v_empty) THEN RAISE EXCEPTION 'verified-empty snapshot did not publish'; END IF;
  PERFORM set_config('app11.test_empty_snapshot_id', v_empty::text, true);

  SELECT b.snapshot_id INTO v_move_target
  FROM app11_private.begin_snapshot(
    98110001, 98110002, '00000000-0000-4000-8000-000000000020',
    'goals-v1', 'synthetic-v1', 'finality-v1',
    '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
    '{"provider":"synthetic","fixture_set":"move-target"}'::jsonb, true
  ) AS b;
  INSERT INTO app11_private.fixture_facts (
    snapshot_id, fixture_id, finalized, stage_id, phase_metadata_verified,
    home_team_id, home_team_name, away_team_id, away_team_name,
    goal_metric_eligibility, team_goal_source, home_goals, away_goals,
    player_goal_coverage_basis, player_goal_observations_expected,
    player_goal_observations_observed
  ) VALUES (v_move_target, 98111001, true, 'stage-A', true, 98112001, 'Alpha', 98112002, 'Beta',
    'eligible', 'played_score', 3, 1, 'validated_player_appearance_set', 0, 0);

  -- Published rows are immutable for the operational writer too.
  v_rejected := false;
  BEGIN
    UPDATE app11_private.player_goal_expected_observations
    SET team_id = 98112003
    WHERE snapshot_id = v_snapshot AND fixture_id = 98111001 AND player_id = 98113001;
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SNAPSHOT_FACTS_IMMUTABLE';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'published expected observation was mutable'; END IF;
  v_rejected := false;
  BEGIN
    UPDATE app11_private.player_goal_contributions
    SET snapshot_id = v_move_target
    WHERE snapshot_id = v_snapshot AND fixture_id = 98111001 AND player_id = 98113001;
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SNAPSHOT_FACT_MOVE_FORBIDDEN';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'contribution snapshot move was allowed'; END IF;

  PERFORM set_config('app11.test_latest_snapshot_id', v_latest::text, true);
  IF (SELECT count(*) FROM app11_private.statistics_snapshots
      WHERE league_id = 98110001 AND season_id = 98110002 AND status = 'published') <> 1 THEN
    RAISE EXCEPTION 'scope does not have exactly one published snapshot';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM app11_private.snapshot_scopes sc
    JOIN app11_private.statistics_snapshots s
      ON s.snapshot_id = sc.current_snapshot_id
     AND s.league_id = sc.league_id
     AND s.season_id = sc.season_id
     AND s.generation = sc.current_generation
    WHERE sc.league_id = 98110001
      AND sc.season_id = 98110002
      AND s.status = 'published'
  ) THEN
    RAISE EXCEPTION 'current snapshot pointer differs from the published scope generation';
  END IF;
END;
$test$;

RESET ROLE;
SET LOCAL ROLE service_role;

DO $read_test$
DECLARE
  v_snapshot uuid := current_setting('app11.test_snapshot_id')::uuid;
  v_page jsonb;
  v_page2 jsonb;
  v_team jsonb;
  v_row jsonb;
  v_cursor jsonb;
  v_bad_cursor text;
  v_count integer;
  v_rejected boolean;
BEGIN
  v_page := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, ' ÁLVARO ', 1, NULL
  );
  IF v_page->>'availability' <> 'ready'
     OR (v_page->>'classified_count')::integer <> 4
     OR (v_page->>'total_matching')::integer <> 2
     OR (v_page->'items'->0->>'player_id')::bigint <> 98113001
     OR (v_page->'items'->0->>'rank')::integer <> 1 THEN
    RAISE EXCEPTION 'player ranking/search/normalization contract failed: %', v_page;
  END IF;
  IF (v_page->'coverage'->>'expected_observations')::integer <> 8
     OR (v_page->'coverage'->>'observed_observations')::integer <> 8
     OR (v_page->'coverage'->>'missing_observations')::integer <> 0 THEN
    RAISE EXCEPTION 'coverage counts were not returned with a ready ranking: %', v_page->'coverage';
  END IF;
  IF jsonb_array_length(v_page->'items'->0->'club_contributions') <> 2
     OR (v_page->'items'->0->'club_contributions'->0->>'team_id')::bigint <> 98112001
     OR (v_page->'items'->0->'club_contributions'->0->>'goals')::integer <> 2
     OR (v_page->'items'->0->'club_contributions'->0->>'expected_goal_observations')::integer <> 1
     OR (v_page->'items'->0->'club_contributions'->0->>'observed_goal_matches')::integer <> 1 THEN
    RAISE EXCEPTION 'per-club aggregation or ordering failed: %', v_page->'items'->0->'club_contributions';
  END IF;
  IF v_page->>'next_cursor' IS NULL THEN RAISE EXCEPTION 'expected a second page'; END IF;

  v_page2 := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, 'alvaro', 1, v_page->>'next_cursor'
  );
  IF (v_page2->'items'->0->>'player_id')::bigint <> 98113003
     OR (v_page2->'items'->0->>'rank')::integer <> 1 THEN
    RAISE EXCEPTION 'cursor page did not preserve the global tied rank: %', v_page2;
  END IF;
  v_rejected := false;
  BEGIN
    PERFORM public.get_app11_player_goals_page(
      v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, 'alvaro', 2, v_page->>'next_cursor'
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_CURSOR_CONTEXT_MISMATCH';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'cursor accepted a changed page size'; END IF;

  v_cursor := convert_from(decode(
    translate(v_page->>'next_cursor', '-_', '+/') || repeat('=', (4 - length(v_page->>'next_cursor') % 4) % 4),
    'base64'
  ), 'UTF8')::jsonb;
  v_bad_cursor := rtrim(translate(replace(encode(convert_to(
    (v_cursor || '{"offset":null}'::jsonb)::text, 'UTF8'), 'base64'), E'\n', ''), '+/', '-_'), '=');
  v_rejected := false;
  BEGIN
    PERFORM public.get_app11_player_goals_page(
      v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, 'alvaro', 1, v_bad_cursor
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_INVALID_CURSOR';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'cursor with NULL offset was accepted'; END IF;

  v_bad_cursor := rtrim(translate(replace(encode(convert_to(
    (v_cursor || '{"offset":2147483648}'::jsonb)::text, 'UTF8'), 'base64'), E'\n', ''), '+/', '-_'), '=');
  v_rejected := false;
  BEGIN
    PERFORM public.get_app11_player_goals_page(
      v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, 'alvaro', 1, v_bad_cursor
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_INVALID_CURSOR';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'out-of-range cursor offset was accepted'; END IF;

  v_page := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  SELECT elem INTO v_row FROM jsonb_array_elements(v_page->'items') AS elem
  WHERE elem->>'player_id' = '98113002';
  IF v_row->>'total_goals' <> '0' OR v_row->>'observed_goal_matches' <> '2' THEN
    RAISE EXCEPTION 'verified zero was lost or treated as missing: %', v_row;
  END IF;
  SELECT elem INTO v_row FROM jsonb_array_elements(v_page->'items') AS elem
  WHERE elem->>'player_id' = '98113004';
  IF v_row->>'total_goals' <> '1' OR v_row->>'observed_goal_matches' <> '2' THEN
    RAISE EXCEPTION 'personal and own goals were not represented independently: %', v_row;
  END IF;

  v_page := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'per_match', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  SELECT elem INTO v_row FROM jsonb_array_elements(v_page->'items') AS elem
  WHERE elem->>'player_id' = '98113001';
  IF (v_row->>'value')::numeric <> 1.5 OR v_row->>'rank' <> '1' THEN
    RAISE EXCEPTION 'Player Goals per-match measure differs from TypeScript: %', v_row;
  END IF;
  v_page := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'per90', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  SELECT elem INTO v_row FROM jsonb_array_elements(v_page->'items') AS elem
  WHERE elem->>'player_id' = '98113001';
  IF (v_row->>'value')::numeric <> 1.5 OR v_row->>'rank' <> '1'
     OR (v_page->>'unavailable_count')::integer <> 0 THEN
    RAISE EXCEPTION 'Player Goals per90 measure or minute denominator differs from TypeScript: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    v_snapshot, 'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'provisional', 98112001, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'ready'
     OR (v_page->>'total_matching')::integer <> 2
     OR (v_page->>'provisional_count')::integer <> 2 THEN
    RAISE EXCEPTION 'historical club filter was not applied before player aggregation: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_partial_snapshot_id')::uuid,
    'synthetic-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'partial' OR v_page->>'reason' <> 'player_goal_coverage_partial'
     OR jsonb_array_length(v_page->'items') <> 0 THEN
    RAISE EXCEPTION 'partial/NULL/missing-row coverage was not suppressed: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_partial_snapshot_id')::uuid,
    'synthetic-v1', 'total', 'desc', 'provisional', 98112031, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'ready'
     OR (v_page->'coverage'->>'expected_observations')::integer <> 2
     OR (v_page->'coverage'->>'observed_observations')::integer <> 2
     OR (v_page->>'total_matching')::integer <> 2 THEN
    RAISE EXCEPTION 'coverage outside the selected club blocked a complete club ranking: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_unknown_snapshot_id')::uuid,
    'synthetic-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'unavailable' OR v_page->>'reason' <> 'player_goal_coverage_unverified' THEN
    RAISE EXCEPTION 'unknown coverage was treated as verified: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_eligibility_unknown_snapshot_id')::uuid,
    'synthetic-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'unavailable'
     OR v_page->>'reason' <> 'player_goal_eligibility_unverified' THEN
    RAISE EXCEPTION 'unverified fixture eligibility was ignored by Player Goals: %', v_page;
  END IF;

  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_empty_snapshot_id')::uuid,
    'synthetic-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 20, NULL
  );
  IF v_page->>'availability' <> 'ready' OR jsonb_array_length(v_page->'items') <> 0 THEN
    RAISE EXCEPTION 'verified empty expected population was not represented explicitly: %', v_page;
  END IF;

  SELECT count(*) INTO v_count FROM app11_private.player_goal_expected_observations WHERE snapshot_id = v_snapshot;
  IF v_count <> 8 THEN RAISE EXCEPTION 'published expected rows are not readable through the private schema'; END IF;
  SELECT count(*) INTO v_count FROM app11_private.player_goal_contributions WHERE snapshot_id = v_snapshot;
  IF v_count <> 8 THEN RAISE EXCEPTION 'raw per-match detail rows were not retained'; END IF;
  IF has_table_privilege('anon', 'app11_private.player_goal_expected_observations', 'INSERT')
     OR has_table_privilege('anon', 'app11_private.player_goal_expected_observations', 'UPDATE')
     OR has_table_privilege('anon', 'app11_private.player_goal_expected_observations', 'DELETE')
     OR has_table_privilege('anon', 'app11_private.player_goal_expected_observations', 'TRUNCATE') THEN
    RAISE EXCEPTION 'anon has write or truncate privilege on expected observations';
  END IF;
  IF has_function_privilege('anon', 'app11_private.publish_snapshot(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon can publish snapshots';
  END IF;
  IF has_function_privilege('anon', 'app11_private.get_app11_team_goals_ranking_internal(uuid,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'app11_private.get_app11_team_goals_ranking_internal(uuid,text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('service_role', 'app11_private.get_app11_team_goals_ranking_internal(uuid,text,text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'a client role can execute the private team-goal helper';
  END IF;
  IF NOT has_function_privilege('winai_function_owner', 'app11_private.get_app11_team_goals_ranking_internal(uuid,text,text,text,text)', 'EXECUTE')
     OR NOT has_schema_privilege('winai_function_owner', 'app11_private', 'USAGE')
     OR NOT has_table_privilege('winai_function_owner', 'app11_private.statistics_snapshots', 'SELECT')
     OR NOT has_table_privilege('winai_function_owner', 'app11_private.fixture_facts', 'SELECT')
     OR EXISTS (
       SELECT 1 FROM pg_roles
       WHERE rolname = 'winai_function_owner' AND (rolcanlogin OR rolsuper OR rolbypassrls)
     )
     OR pg_has_role('anon', 'winai_function_owner', 'MEMBER')
     OR pg_has_role('authenticated', 'winai_function_owner', 'MEMBER')
     OR pg_has_role('service_role', 'winai_function_owner', 'MEMBER') THEN
    RAISE EXCEPTION 'team-goal helper owner is not isolated with read-only privileges';
  END IF;
  IF has_table_privilege('service_role', 'app11_private.statistics_snapshots', 'INSERT')
     OR has_table_privilege('service_role', 'app11_private.statistics_snapshots', 'UPDATE')
     OR has_table_privilege('service_role', 'app11_private.statistics_snapshots', 'DELETE')
     OR has_table_privilege('service_role', 'app11_private.statistics_snapshots', 'TRUNCATE')
     OR has_table_privilege('service_role', 'app11_private.snapshot_scopes', 'INSERT')
     OR has_table_privilege('service_role', 'app11_private.snapshot_scopes', 'UPDATE')
     OR has_table_privilege('service_role', 'app11_private.snapshot_scopes', 'DELETE')
     OR has_table_privilege('service_role', 'app11_private.snapshot_scopes', 'TRUNCATE') THEN
    RAISE EXCEPTION 'service_role can directly bypass snapshot publication lifecycle';
  END IF;
  IF has_table_privilege('service_role', 'app11_private.fixture_facts', 'TRUNCATE')
     OR has_table_privilege('service_role', 'app11_private.player_goal_contributions', 'TRUNCATE')
     OR has_table_privilege('service_role', 'app11_private.player_goal_expected_observations', 'TRUNCATE') THEN
    RAISE EXCEPTION 'service_role can truncate snapshot facts';
  END IF;
END;
$read_test$;

RESET ROLE;
SET LOCAL ROLE winai_function_owner;

DO $team_goals_test$
DECLARE
  v_team jsonb;
  v_row jsonb;
BEGIN
  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_snapshot_id')::uuid, 'team_goals_for', 'total', 'desc', 'all'
  );
  IF v_team->>'comparable' <> 'true' OR jsonb_array_length(v_team->'items') <> 3 THEN
    RAISE EXCEPTION 'team ranking included an excluded fixture or lost comparability: %', v_team;
  END IF;
  SELECT elem INTO v_row FROM jsonb_array_elements(v_team->'items') AS elem WHERE elem->>'team_id' = '98112001';
  IF v_row->>'value' <> '3' OR v_row->>'rank' <> '1' THEN RAISE EXCEPTION 'Alpha team goals mismatch: %', v_row; END IF;
  SELECT elem INTO v_row FROM jsonb_array_elements(v_team->'items') AS elem WHERE elem->>'team_id' = '98112002';
  IF v_row->>'value' <> '3' OR v_row->>'rank' <> '1' THEN RAISE EXCEPTION 'Beta team goals mismatch: %', v_row; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_team->'items') AS elem WHERE elem->>'team_id' IN ('98112991','98112992')) THEN
    RAISE EXCEPTION 'administrative result entered team-goal ranking';
  END IF;

  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_snapshot_id')::uuid, 'team_goals_for', 'per_match', 'desc', 'all'
  );
  IF jsonb_array_length(v_team->'items') <> 0
     OR (v_team->>'classified_count')::integer <> 0
     OR (v_team->>'insufficient_sample_count')::integer <> 3 THEN
    RAISE EXCEPTION 'under-threshold teams entered per-match ranking: %', v_team;
  END IF;

  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_t09_snapshot_id')::uuid, 'team_goals_for', 'per_match', 'desc', 'all'
  );
  SELECT elem INTO v_row FROM jsonb_array_elements(v_team->'items') AS elem
  WHERE elem->>'team_id' = '98112101';
  IF (v_row->>'value')::numeric <> 12
     OR (v_row->>'observed_fixtures')::integer <> 3
     OR (v_row->>'required_fixtures')::integer <> 3
     OR v_team->>'comparable' <> 'true' THEN
    RAISE EXCEPTION 'T09 per-match mean or verified threshold mismatch: %', v_team;
  END IF;

  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_t09_snapshot_id')::uuid, 'team_goals_for', 'total', 'desc', 'all'
  );
  SELECT elem INTO v_row FROM jsonb_array_elements(v_team->'items') AS elem
  WHERE elem->>'team_id' = '98112101';
  IF v_team->>'availability' <> 'partial'
     OR v_team->>'comparable' <> 'false'
     OR v_team->>'classified_count' <> '0'
     OR v_team->>'unavailable_count' <> '5'
     OR v_row->>'value' <> '36'
     OR v_row->>'observed_fixtures' <> '3'
     OR v_row->>'eligible_fixtures' <> '4'
     OR v_row->>'sample_class' <> 'provisional'
     OR v_row->'rank' <> 'null'::jsonb THEN
    RAISE EXCEPTION 'T09 partial total was lost, ranked or counted as certified: %', v_team;
  END IF;

  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_admin_eligible_snapshot_id')::uuid, 'team_goals_for', 'total', 'desc', 'all'
  );
  IF v_team->>'availability' <> 'unavailable'
     OR v_team->>'reason' <> 'administrative_goal_source_unverified'
     OR jsonb_array_length(v_team->'items') <> 0 THEN
    RAISE EXCEPTION 'administrative-only score incorrectly entered Team Goals: %', v_team;
  END IF;

  v_team := app11_private.get_app11_team_goals_ranking_internal(
    current_setting('app11.test_phase_unknown_snapshot_id')::uuid, 'team_goals_for', 'total', 'desc', 'all'
  );
  IF v_team->>'availability' <> 'unavailable' OR v_team->>'reason' <> 'phase_metadata_unverified' THEN
    RAISE EXCEPTION 'missing phase metadata was treated as comparable: %', v_team;
  END IF;
END;
$team_goals_test$;

RESET ROLE;
SET LOCAL ROLE anon;

DO $synthetic_api_gate$
DECLARE
  v_rejected boolean := false;
  v_count integer;
BEGIN
  BEGIN
    PERFORM public.get_app11_player_goals_page(
      current_setting('app11.test_snapshot_id')::uuid,
      'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 10, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SNAPSHOT_UNAVAILABLE';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'anon could read a published synthetic snapshot'; END IF;
  v_rejected := false;
  BEGIN
    PERFORM public.get_app11_team_goals_ranking(
      current_setting('app11.test_snapshot_id')::uuid, 'team_goals_for', 'total', 'desc', 'all'
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SNAPSHOT_UNAVAILABLE';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'anon could query a synthetic Team Goals snapshot'; END IF;
  SELECT count(*) INTO v_count
  FROM app11_private.player_goal_expected_observations
  WHERE snapshot_id = current_setting('app11.test_snapshot_id')::uuid;
  IF v_count <> 0 THEN RAISE EXCEPTION 'anon could read synthetic expected-population rows'; END IF;
END;
$synthetic_api_gate$;

RESET ROLE;
SET LOCAL ROLE service_role;

DO $retention_test$
DECLARE
  v_snapshot uuid := current_setting('app11.test_snapshot_id')::uuid;
  v_deleted integer;
  v_expires_at timestamptz;
  v_generation_before bigint;
  v_retry_rejected boolean := false;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM app11_private.statistics_snapshots
    WHERE snapshot_id = v_snapshot AND status = 'retained'
      AND retained_at >= published_at
  ) THEN
    RAISE EXCEPTION 'retention age did not begin at snapshot replacement';
  END IF;
  v_expires_at := clock_timestamp() + interval '1 hour';
  PERFORM app11_private.register_snapshot_lease(v_snapshot, '00000000-0000-4000-8000-000000000021', v_expires_at);
  PERFORM app11_private.register_snapshot_lease(v_snapshot, '00000000-0000-4000-8000-000000000021', clock_timestamp() + interval '30 minutes');
  IF (SELECT expires_at FROM app11_private.snapshot_leases
      WHERE lease_id = '00000000-0000-4000-8000-000000000021') IS DISTINCT FROM v_expires_at THEN
    RAISE EXCEPTION 'lease renewal shortened the current lease';
  END IF;
  v_deleted := app11_private.cleanup_retained_snapshots(clock_timestamp() + interval '100 years');
  IF v_deleted < 1 THEN RAISE EXCEPTION 'retention did not clean unleased superseded/retained snapshots'; END IF;
  SELECT next_generation INTO v_generation_before
  FROM app11_private.snapshot_scopes WHERE league_id = 98110001 AND season_id = 98110002;
  BEGIN
    PERFORM app11_private.begin_snapshot(
      98110001, 98110002, '00000000-0000-4000-8000-000000000013',
      'goals-v1', 'synthetic-v1', 'finality-v1',
      '{"sample_policy":{"player_goals":{"total":2,"per_match":2,"per90":2}}}'::jsonb,
      '{"provider":"synthetic","fixture_set":"out-of-order-stale"}'::jsonb, true
    );
  EXCEPTION WHEN OTHERS THEN
    v_retry_rejected := SQLERRM = 'APP11_BUILD_KEY_EXPIRED';
  END;
  IF NOT v_retry_rejected THEN RAISE EXCEPTION 'retained build key retry allocated a new generation'; END IF;
  IF (SELECT next_generation FROM app11_private.snapshot_scopes
      WHERE league_id = 98110001 AND season_id = 98110002) <> v_generation_before THEN
    RAISE EXCEPTION 'expired build-key retry advanced generation';
  END IF;
  PERFORM set_config('app11.test_deleted_snapshot_id', current_setting('app11.test_stale_snapshot_id'), true);
END;
$retention_test$;

RESET ROLE;
SET LOCAL ROLE service_role;

DO $retained_read_test$
DECLARE
  v_page jsonb;
  v_rejected boolean := false;
BEGIN
  v_page := public.get_app11_player_goals_page(
    current_setting('app11.test_snapshot_id')::uuid,
    'team-goals-per-match-min3-pct20-v1', 'total', 'desc', 'classified', NULL, NULL, 'alvaro', 10, NULL
  );
  IF v_page->>'availability' <> 'ready' OR (v_page->>'total_matching')::integer <> 2 THEN
    RAISE EXCEPTION 'leased retained snapshot was not readable: %', v_page;
  END IF;
  BEGIN
    PERFORM public.get_app11_player_goals_page(
      current_setting('app11.test_deleted_snapshot_id')::uuid,
      'synthetic-v1', 'total', 'desc', 'classified', NULL, NULL, NULL, 10, NULL
    );
  EXCEPTION WHEN OTHERS THEN
    v_rejected := SQLERRM = 'APP11_SNAPSHOT_UNAVAILABLE';
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'expired snapshot did not return explicit unavailability'; END IF;
END;
$retained_read_test$;

ROLLBACK;
