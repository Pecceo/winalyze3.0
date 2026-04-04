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
  resolvePlayerPositionGroup,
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
  });

  test('numeric and collection helpers normalize values correctly', () => {
    expect(uniqNumbers([1, 1, 2, -1, 0, 3.7])).toEqual([1, 2, 3]);
    expect(chunkNumbers([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkStrings(['a', 'b', 'c'], 2)).toEqual([['a', 'b'], ['c']]);
    expect(sumMaybe(null, undefined)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(per90(10, 45)).toBe(20);
    expect(asNumber('12', 0)).toBe(12);
    expect(asNumberNullable('x')).toBeNull();
    expect(average([2, 4, 6])).toBe(4);
  });

  test('lineup normalization keeps starters and resolves role groups', () => {
    const rows = [
      {
        player_id: 1,
        team_id: 10,
        type_id: 11,
        player: { display_name: 'A', position_id: 24, image_path: ' img ' },
      },
      {
        player_id: 2,
        team_id: 10,
        type_id: 11,
        player: { name: 'Mid', position_id: 8 },
      },
      {
        player_id: 3,
        team_id: 20,
        type_id: 11,
        player: { name: 'Att', position_id: 11 },
      },
    ];
    const out = normalizeLineupCandidates({
      rows,
      teamIds: [10, 20],
      teamNameById: { 10: 'Home', 20: 'Away' },
      maxPerTeam: 2,
    });

    expect(out[0]).toMatchObject({
      playerId: 1,
      isGoalkeeper: true,
      positionGroup: 'gk',
      playerImagePath: 'img',
    });
    expect(out[1]).toMatchObject({ playerId: 2, positionGroup: 'mid' });
    expect(out[2]).toMatchObject({ playerId: 3, positionGroup: 'att' });
    expect(resolvePlayerPositionGroup(4)).toBe('def');
  });

  test('recent summaries include new player markets', () => {
    const out = summarizeRecentRows([
      {
        minutes_played: 90,
        shots_total: 2,
        shots_on_target: 1,
        key_passes: 3,
        tackles: 4,
        fouls: 1,
        fouls_drawn: 2,
        interceptions: 3,
        passes: 50,
        successful_dribbles: 4,
        duels_won: 7,
        aerials_won: 3,
        offsides: 1,
        yellow_cards: 0,
        saves: 0,
        expected_goals: 0.6,
        expected_assists: 0.3,
        accurate_passes_percentage: 88,
      },
      {
        minutes_played: 45,
        shots_total: 1,
        passes: 20,
        successful_dribbles: 1,
        expected_assists: 0.1,
        accurate_passes_percentage: 80,
      },
    ]);

    expect(out.sampleMatches).toBe(2);
    expect(out.recentPer90.fouls_drawn).toBeCloseTo(1.3333333333, 5);
    expect(out.recentPer90.successful_dribbles).toBeCloseTo(3.3333333333, 5);
    expect(out.recentPer90.xa).toBeCloseTo(0.2666666666, 5);
  });

  test('resolveSettledActualValue supports match, referee and new player markets', () => {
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
      expected_goals_home: 1.8,
      expected_goals_away: 0.9,
      attacks_home: 92,
      attacks_away: 78,
      dangerous_attacks_home: 37,
      dangerous_attacks_away: 30,
      total_crosses_home: 19,
      total_crosses_away: 11,
      possession_home: 58,
      possession_away: 42,
    };

    expect(
      resolveSettledActualValue({
        card: makeCard({ id: 'm1', scope: 'match', marketKey: 'match_total_cards' }),
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBe(6);
    expect(
      resolveSettledActualValue({
        card: makeCard({ id: 'r1', scope: 'referee', marketKey: 'ref_match_fouls' }),
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBe(24);

    const playerRowKey = playerCandidateKey(88, 10);
    const playerMap = new Map([
      [
        playerRowKey,
        {
          minutes_played: 77,
          successful_dribbles: 4,
          expected_assists: 0.5,
        },
      ],
    ]);
    expect(
      resolveSettledActualValue({
        card: makeCard({
          id: 'p1',
          scope: 'player',
          entityId: 88,
          teamId: 10,
          marketKey: 'player_successful_dribbles',
        }),
        context,
        matchStats,
        playerRowsByKey: playerMap,
      }),
    ).toBe(4);
    expect(
      resolveSettledActualValue({
        card: makeCard({ id: 't1', scope: 'team', marketKey: 'team_xg', teamId: 20, side: 'away' }),
        context,
        matchStats,
        playerRowsByKey: new Map(),
      }),
    ).toBe(0.9);
  });

  test('final status, telemetry and caps helpers behave as expected', () => {
    expect(pickPlayerName({ display_name: '  Disp ' }, 1)).toBe('Disp');
    expect(normalizeImagePath('  /img.png ')).toBe('/img.png');
    expect(isGoalkeeperCandidate({ positionId: 24 })).toBe(true);
    expect(fallbackExpectedMinutes({ isStarter: true } as never)).toBe(76);
    expect(getRecentRowSortTime({ updated_at: '2026-01-02T12:00:00Z' })).toBe(
      Date.parse('2026-01-02T12:00:00Z'),
    );
    expect(isFinalFixtureStatus(' ft ')).toBe(true);
    expect(roundProbability(1.2)).toBe(100);
    expect(formatTelemetryLine(7.54)).toBe('7.5');

    const telemetry = createMarketLikeTelemetryCollector();
    telemetry.consume({
      kind: 'selected',
      scope: 'match',
      marketKey: 'match_total_shots',
      expected: 24,
      targetProb: 0.62,
      targetTolerance: 0.08,
      direction: 'over',
      line: 21.5,
      prob: 0.6,
    });
    expect(telemetry.lineDistribution['match_total_shots|over|21.5']).toBe(1);

    const cards: PredictionCard[] = [
      ...Array.from({ length: 390 }).map((_, i) =>
        makeCard({ id: `p-${i}`, scope: 'player', marketKey: 'player_shots', teamId: 10 }),
      ),
      ...Array.from({ length: 200 }).map((_, i) =>
        makeCard({ id: `t-${i}`, scope: 'team', marketKey: 'team_shots', teamId: 10 }),
      ),
      ...Array.from({ length: 120 }).map((_, i) =>
        makeCard({ id: `m-${i}`, scope: 'match', marketKey: 'match_total_shots', teamId: 10 }),
      ),
      ...Array.from({ length: 90 }).map((_, i) =>
        makeCard({ id: `r-${i}`, scope: 'referee', marketKey: 'ref_match_fouls' }),
      ),
    ];
    const limited = limitPredictionCards(cards);
    expect(limited.length).toBe(640);
    expect(limited.filter((card) => card.scope === 'player')).toHaveLength(360);
    expect(limited.filter((card) => card.scope === 'match')).toHaveLength(80);
    expect(compressPredictionCards(limited)).toBe(limited);

    const target: Record<string, number> = {};
    setIfNumber(target, 'a', 1);
    setIfNumber(target, 'b', null);
    expect(target).toEqual({ a: 1 });
  });
});
