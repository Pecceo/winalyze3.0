import {
  asNumber,
  asNumberNullable,
  average,
  buildFixtureTeamOrFilter,
  chunkNumbers,
  chunkStrings,
  clamp,
  compressPredictionCards,
  createMarketLikeTelemetryCollector,
  fallbackExpectedMinutes,
  formatTelemetryLine,
  getRecentRowSortTime,
  isFinalFixtureStatus,
  isGoalkeeperCandidate,
  limitPredictionCards,
  normalizeImagePath,
  normalizeLineupCandidates,
  per90,
  pickPlayerName,
  playerCandidateKey,
  resolveSettledActualValue,
  roundProbability,
  setIfNumber,
  sumMaybe,
  summarizeRecentRows,
  uniqNumbers,
} from '../services/queries.helpers';
import { makeCard } from '../test-utils';
import type { PredictionCard } from '../types';

describe('queries helpers', () => {
  test('buildFixtureTeamOrFilter builds valid filter and throws for invalid ids', () => {
    expect(buildFixtureTeamOrFilter(22)).toBe('home_team_id.eq.22,away_team_id.eq.22');
    expect(() => buildFixtureTeamOrFilter(0)).toThrow('invalid teamId');
    expect(() => buildFixtureTeamOrFilter(Number.NaN)).toThrow('invalid teamId');
  });

  test('uniq/chunk helpers normalize values correctly', () => {
    expect(uniqNumbers([1, 1, 2, -1, 0, 3.7])).toEqual([1, 2, 3]);
    expect(chunkNumbers([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkNumbers([1, 2], 0)).toEqual([[1, 2]]);
    expect(chunkStrings(['a', 'b', 'c'], 2)).toEqual([['a', 'b'], ['c']]);
    expect(chunkStrings(['a', 'b'], -1)).toEqual([['a', 'b']]);
  });

  test('numeric helpers clamp/average/sum/per90 and coercion', () => {
    expect(sumMaybe(null, undefined)).toBe(0);
    expect(sumMaybe(2, null)).toBe(2);
    expect(sumMaybe(2, 3)).toBe(5);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(per90(10, 0)).toBe(0);
    expect(per90(10, 45)).toBe(20);
    expect(asNumber('12', 0)).toBe(12);
    expect(asNumber('x', 3)).toBe(3);
    expect(asNumberNullable('9')).toBe(9);
    expect(asNumberNullable('x')).toBeNull();
    expect(average([])).toBeNull();
    expect(average([2, 4, 6])).toBe(4);
  });

  test('lineup normalization keeps starters, dedupes and caps per team', () => {
    const rows = [
      {
        player_id: 1,
        team_id: 10,
        type_id: 11,
        player: { display_name: 'A', position_id: 24, image_path: ' img ' },
      },
      {
        player_id: 1,
        team_id: 10,
        type_id: 11,
        player: { display_name: 'A', position_id: 24 },
      },
      {
        player_id: 2,
        team_id: 10,
        type_id: 12,
        player: { name: 'Bench B', position_id: 10 },
      },
      {
        player_id: 3,
        team_id: 20,
        type_id: 11,
        player: { name: 'C' },
      },
      {
        player_id: 4,
        team_id: 30,
        type_id: 11,
        player: { name: 'Ignored Team' },
      },
    ];
    const out = normalizeLineupCandidates({
      rows,
      teamIds: [10, 20],
      teamNameById: { 10: 'Home', 20: 'Away' },
      maxPerTeam: 1,
    });

    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      playerId: 1,
      teamId: 10,
      playerName: 'A',
      teamName: 'Home',
      isStarter: true,
      isGoalkeeper: true,
      playerImagePath: 'img',
    });
    expect(out[1]).toMatchObject({ playerId: 3, teamId: 20 });
  });

  test('name/image/goalkeeper helpers handle fallbacks', () => {
    expect(pickPlayerName({ display_name: '  Disp ' }, 1)).toBe('Disp');
    expect(pickPlayerName({ name: ' Name ' }, 1)).toBe('Name');
    expect(pickPlayerName(null, 8)).toBe('Player 8');
    expect(normalizeImagePath('  /img.png ')).toBe('/img.png');
    expect(normalizeImagePath('   ')).toBeNull();
    expect(isGoalkeeperCandidate({ positionId: 24 })).toBe(true);
    expect(isGoalkeeperCandidate({ savesPer90: 0.4 })).toBe(true);
    expect(isGoalkeeperCandidate({ positionId: 10, savesPer90: 0.1 })).toBe(false);
  });

  test('summarizeRecentRows computes per90 and pass pct with clamps', () => {
    const out = summarizeRecentRows([
      {
        minutes_played: 90,
        shots_total: 2,
        shots_on_target: 1,
        key_passes: 3,
        tackles: 4,
        fouls: 1,
        passes: 50,
        yellow_cards: 0,
        saves: 0,
        expected_goals: 0.6,
        accurate_passes_percentage: 88,
      },
      {
        minutes_played: 45,
        shots_total: 1,
        shots_on_target: 0,
        key_passes: 1,
        tackles: 1,
        fouls: 2,
        passes: 20,
        yellow_cards: 1,
        saves: 0,
        expected_goals: 0.2,
        accurate_passes_percentage: 80,
      },
      { minutes_played: 0, passes: 10, accurate_passes_percentage: 100 },
    ]);

    expect(out.sampleMatches).toBe(3);
    expect(out.expectedMinutes).toBe(67.5);
    expect(out.recentPer90.shots).toBeCloseTo(2, 5);
    expect(out.recentPer90.passes).toBeCloseTo(53.3333333333, 5);
    expect(out.recentPct.accurate_pass_pct).toBe(89.33333333333333);

    const fallback = summarizeRecentRows([{ minutes_played: 0 }, { minutes_played: null }]);
    expect(fallback.expectedMinutes).toBe(72);
    expect(fallback.recentPer90).toEqual({});
  });

  test('sort time/key/minutes helpers work', () => {
    expect(getRecentRowSortTime({ fixture: { date: '2026-01-01T12:00:00Z' } })).toBe(
      Date.parse('2026-01-01T12:00:00Z'),
    );
    expect(getRecentRowSortTime({ updated_at: '2026-01-02T12:00:00Z' })).toBe(
      Date.parse('2026-01-02T12:00:00Z'),
    );
    expect(getRecentRowSortTime({ updated_at: 'bad-date' })).toBe(0);
    expect(fallbackExpectedMinutes({ isStarter: true } as never).valueOf()).toBe(76);
    expect(fallbackExpectedMinutes({ isStarter: false } as never).valueOf()).toBe(58);
    expect(playerCandidateKey(5, 7)).toBe('7:5');
  });

  test('resolveSettledActualValue resolves by scope and handles missing data', () => {
    const context = { fixtureId: 99, homeTeamId: 10, awayTeamId: 20 };
    const matchStats = {
      shots_home: 15,
      shots_away: 10,
      shots_on_target_home: 6,
      shots_on_target_away: 3,
      corners_home: 8,
      corners_away: 4,
      fouls_home: 11,
      fouls_away: 13,
      offsides_home: 2,
      offsides_away: 1,
      yellow_cards_home: 3,
      yellow_cards_away: 2,
      red_cards_home: 1,
      red_cards_away: 0,
      tackles_home: 22,
      tackles_away: 20,
      possession_home: 58,
      possession_away: 42,
    };

    const refereeCard = makeCard({
      id: 'r1',
      scope: 'referee',
      marketKey: 'match_total_cards',
    });
    expect(
      resolveSettledActualValue({
        card: refereeCard,
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBe(6);

    const playerRowKey = playerCandidateKey(88, 10);
    const playerMap = new Map([[playerRowKey, { minutes_played: 77, shots_total: 4, fouls: 1 }]]);
    const playerCard = makeCard({
      id: 'p1',
      scope: 'player',
      entityId: 88,
      teamId: 10,
      marketKey: 'player_shots',
    });
    expect(
      resolveSettledActualValue({
        card: playerCard,
        context,
        matchStats,
        playerRowsByKey: playerMap,
      }),
    ).toBe(4);

    const playerNoMinutes = makeCard({
      id: 'p2',
      scope: 'player',
      entityId: 88,
      teamId: 10,
      marketKey: 'player_fouls_committed',
    });
    expect(
      resolveSettledActualValue({
        card: playerNoMinutes,
        context,
        matchStats,
        playerRowsByKey: new Map([[playerRowKey, { minutes_played: 0, fouls: 2 }]]),
      }),
    ).toBeNull();

    const teamCard = makeCard({
      id: 't1',
      scope: 'team',
      marketKey: 'team_possession_pct',
      teamId: 20,
      side: 'away',
    });
    expect(
      resolveSettledActualValue({
        card: teamCard,
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBe(42);

    const unknownTeam = makeCard({ id: 't2', scope: 'team', marketKey: 'team_shots', teamId: 99 });
    expect(
      resolveSettledActualValue({
        card: unknownTeam,
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBeNull();
  });

  test('final status / probability / telemetry helpers', () => {
    expect(isFinalFixtureStatus(' ft ')).toBe(true);
    expect(isFinalFixtureStatus('LIVE')).toBe(false);
    expect(roundProbability(1.2)).toBe(100);
    expect(roundProbability(-1)).toBe(0);
    expect(formatTelemetryLine(7.54)).toBe('7.5');
    expect(formatTelemetryLine(Number.NaN)).toBe('na');

    const telemetry = createMarketLikeTelemetryCollector();
    telemetry.consume({
      kind: 'skipped_tolerance',
      scope: 'team',
      marketKey: 'team_shots',
      expected: 12,
      targetProb: 0.6,
      targetTolerance: 0.03,
    });
    telemetry.consume({
      kind: 'selected',
      scope: 'team',
      marketKey: 'team_shots',
      expected: 12,
      targetProb: 0.6,
      targetTolerance: 0.03,
      direction: 'over',
      line: 10.5,
      prob: 0.62,
    });

    expect(telemetry.skippedByTolerance).toBe(1);
    expect(telemetry.lineDistribution['team_shots|over|10.5']).toBe(1);
  });

  test('limit/compress helpers enforce caps by scope', () => {
    const cards: PredictionCard[] = [
      ...Array.from({ length: 450 }).map((_, i) =>
        makeCard({ id: `p-${i}`, scope: 'player', marketKey: 'player_shots', teamId: 10 }),
      ),
      ...Array.from({ length: 180 }).map((_, i) =>
        makeCard({ id: `t-${i}`, scope: 'team', marketKey: 'team_shots', teamId: 10 }),
      ),
      ...Array.from({ length: 80 }).map((_, i) =>
        makeCard({
          id: `r-${i}`,
          scope: 'referee',
          marketKey: 'match_total_shots',
        }),
      ),
    ];
    const limited = limitPredictionCards(cards);
    expect(limited.length).toBe(600);
    expect(limited.filter((card) => card.scope === 'player')).toHaveLength(420);
    expect(limited.filter((card) => card.scope === 'team')).toHaveLength(140);
    expect(limited.filter((card) => card.scope === 'referee')).toHaveLength(40);
    expect(compressPredictionCards(limited)).toBe(limited);
  });

  test('setIfNumber writes only when value is numeric', () => {
    const target: Record<string, number> = {};
    setIfNumber(target, 'a', 1);
    setIfNumber(target, 'b', null);
    expect(target).toEqual({ a: 1 });
  });
});
