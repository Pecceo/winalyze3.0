import type { CompareV2Payload } from './compareV2';

const hash = 'a'.repeat(64);
const ranges = [
  '1-2',
  '1-3',
  '1-4',
  '1-5',
  '1-6',
  '2-3',
  '2-4',
  '2-5',
  '2-6',
  '3-4',
  '3-5',
  '3-6',
  '4-6',
  '5-6',
];
const lines = [0.5, 1.5, 2.5, 3.5, 4.5] as const;
const h1MatchLines = [0.5, 1.5, 2.5] as const;
const h1TeamLines = [0.5, 1.5] as const;
const meta = <T extends string>(selectorId: T, family: string, period = 'FT', scope = 'match') => ({
  selector_id: selectorId,
  family,
  period,
  scope,
  status: 'READY' as const,
  provenance_hash: hash,
});

export const compareV2PayloadFixture: CompareV2Payload = {
  fixture_id: 123,
  emission_id: '123e4567-e89b-42d3-a456-426614174000',
  emitted_at: '2026-09-21T08:00:00.000Z',
  feature_snapshot_id: 'fixture:123:cutoff',
  source_revision_set_hash: hash,
  deployment_manifest_hash: hash,
  deployment_manifest_internal_hash: hash,
  selector_registry_hash: hash,
  source_dependency_manifest_hash: hash,
  universe_version: 'future_winalyze_v1_excludes_27_390_486_609',
  provenance_root_hash: hash,
  serving_contract_version: '3.0.0',
  readiness: 'READY',
  markets: {
    possession: {
      ...meta('possession', 'possession'),
      expected_home_percent: 55,
      expected_away_percent: 45,
    },
    tackles: {
      ...meta('tackles', 'tackles'),
      expected_home: 10,
      expected_away: 12,
      expected_total: 22,
      line: 21.5,
      over_percent: 75,
      under_percent: 25,
    },
    fouls: {
      selector_id: 'fouls',
      family: 'FOULS_FT',
      period: 'FT',
      scope: 'match',
      status: 'READY',
      provenance_hash: hash,
      package_hash: '009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845',
      expected_home: 12.1,
      expected_away: 13.1,
      expected_total: 25.2,
      line: 25.5,
      over_percent: 44.4,
      under_percent: 55.6,
    },
    btts: { ...meta('btts', 'btts'), yes_percent: 60, no_percent: 40 },
    uo_match: {
      ...meta('uo_match', 'uo_match'),
      lines: lines.map((line) => ({ line, over_percent: 60, under_percent: 40 })),
    },
    uo_team: {
      ...meta('uo_team', 'uo_team', 'FT', 'team'),
      lines: (['home', 'away'] as const).flatMap((side) =>
        lines.map((line) => ({ side, line, over_percent: 60, under_percent: 40 })),
      ),
    },
    multigol_match: {
      ...meta('multigol_match', 'multigol_match'),
      ranges: ranges.map((range) => ({ range, probability_percent: 50 })),
    },
    multigol_team: {
      ...meta('multigol_team', 'multigol_team', 'FT', 'team'),
      ranges: (['home', 'away'] as const).flatMap((side) =>
        ranges.map((range) => ({ side, range, probability_percent: 50 })),
      ),
    },
    c22_2t_1x2_uo: {
      ...meta('c22_2t_1x2_uo', 'c22_2t_1x2_uo', 'H2'),
      period: 'H2',
      outcomes: ([0.5, 1.5, 2.5] as const).flatMap((line) =>
        (['H', 'D', 'A'] as const).flatMap((result) =>
          (['OVER', 'UNDER'] as const).map((total_side) => ({
            line,
            result,
            total_side,
            probability_percent: total_side === 'OVER' ? 65 : 35,
          })),
        ),
      ),
    },
    uo_match_1h: {
      ...meta('uo_match_1h', 'GOALS', 'H1'),
      period: 'H1',
      scope: 'match',
      lines: h1MatchLines.map((line) => ({ line, over_percent: 51, under_percent: 49 })),
    },
    uo_team_1h: {
      ...meta('uo_team_1h', 'GOALS', 'H1', 'team'),
      period: 'H1',
      scope: 'team',
      lines: (['home', 'away'] as const).flatMap((side) =>
        h1TeamLines.map((line) => ({ side, line, over_percent: 52, under_percent: 48 })),
      ),
    },
    c06_gng_uo: {
      ...meta('c06_gng_uo', 'GOAL_COMBO'),
      outcomes: lines.flatMap((line) =>
        (['goal', 'nogoal'] as const).flatMap((goal_side) =>
          (['over', 'under'] as const).map((total_side) => ({
            line,
            goal_side,
            total_side,
            probability_percent: 53,
          })),
        ),
      ),
    },
    c16_uo_home_away: {
      ...meta('c16_uo_home_away', 'GOAL_COMBO'),
      outcomes: lines.flatMap((line) =>
        (['over', 'under'] as const).flatMap((home_side) =>
          (['over', 'under'] as const).map((away_side) => ({
            line,
            home_side,
            away_side,
            probability_percent: 54,
          })),
        ),
      ),
    },
    cc_goal_or_over: {
      ...meta('cc_goal_or_over', 'GOAL_COMBO'),
      lines: lines.map((line) => ({ line, yes_percent: 55, no_percent: 45 })),
    },
    cc_goal_or_under: {
      ...meta('cc_goal_or_under', 'GOAL_COMBO'),
      lines: lines.map((line) => ({ line, yes_percent: 56, no_percent: 44 })),
    },
    cc_nogoal_or_over: {
      ...meta('cc_nogoal_or_over', 'GOAL_COMBO'),
      lines: lines.map((line) => ({ line, yes_percent: 57, no_percent: 43 })),
    },
    cc_nogoal_or_under: {
      ...meta('cc_nogoal_or_under', 'GOAL_COMBO'),
      lines: lines.map((line) => ({ line, yes_percent: 58, no_percent: 42 })),
    },
  },
};
