import { track } from '@/core/analytics';

import { __queriesInternals } from '../services/queries';
import { createSupabaseMock, makeCard } from '../test-utils';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

describe('queries internals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resolveFixtureContext throws when league is not available', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 9001,
          league_id: null,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
    ]);

    await expect(
      __queriesInternals.resolveFixtureContext(client, {
        fixtureId: 9001,
        leagueId: 0,
        homeTeam: { id: 10, name: 'Home', logo: null },
        awayTeam: { id: 20, name: 'Away', logo: null },
        referee: null,
      }),
    ).rejects.toThrow('leagueId not available');
  });

  test('fetchTeamHistoricalAverages aggregates team xg, attacks and crosses', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'then',
        data: [
          { id: 11, home_team_id: 10, away_team_id: 20, date: '2026-02-01T12:00:00Z' },
          { id: 12, home_team_id: 30, away_team_id: 10, date: '2026-01-25T12:00:00Z' },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'then',
        data: [
          {
            fixture_id: 11,
            shots_home: 14,
            shots_away: 8,
            expected_goals_home: 1.5,
            expected_goals_away: 0.7,
            attacks_home: 90,
            attacks_away: 75,
            dangerous_attacks_home: 36,
            dangerous_attacks_away: 28,
            total_crosses_home: 17,
            total_crosses_away: 11,
            possession_home: 58,
            possession_away: 42,
          },
          {
            fixture_id: 12,
            shots_home: 16,
            shots_away: 9,
            expected_goals_home: 1.8,
            expected_goals_away: 1.1,
            attacks_home: 95,
            attacks_away: 80,
            dangerous_attacks_home: 38,
            dangerous_attacks_away: 31,
            total_crosses_home: 19,
            total_crosses_away: 13,
            possession_home: 55,
            possession_away: 45,
          },
        ],
      },
    ]);

    const out = await __queriesInternals.fetchTeamHistoricalAverages(client, {
      leagueId: 39,
      seasonId: 2026,
      teamId: 10,
      beforeDateISO: '2026-02-15T00:00:00Z',
      maxMatches: 8,
    });

    expect(out.sampleMatches).toBe(2);
    expect(out.averages.xg).toBe(1.3);
    expect(out.averages.attacks).toBe(85);
    expect(out.averages.crosses).toBe(15);
  });

  test('resolveFixturePlayers falls back to per90 rows and keeps role groups', async () => {
    const client = createSupabaseMock([
      { table: 'lineups', kind: 'then', data: [] },
      {
        table: 'player_general_stats_per90',
        kind: 'then',
        data: [
          {
            player_id: 101,
            team_id: 10,
            saves_per90: 0.4,
            player: { display_name: 'GK Home', position_id: 24, image_path: ' /gk.png ' },
          },
          {
            player_id: 202,
            team_id: 20,
            saves_per90: 0.1,
            player: { name: 'Away Mid', position_id: 8 },
          },
        ],
      },
    ]);

    const out = await __queriesInternals.resolveFixturePlayers(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      { 10: 'Home', 20: 'Away' },
    );

    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      playerId: 101,
      teamId: 10,
      positionGroup: 'gk',
      playerImagePath: '/gk.png',
    });
    expect(out[1]).toMatchObject({ playerId: 202, teamId: 20, positionGroup: 'mid' });
  });

  test('buildPlayerPacks computes prior/recent and keeps role metadata', async () => {
    const candidates = [
      {
        playerId: 11,
        teamId: 10,
        playerName: 'Home 11',
        playerImagePath: '/h11.png',
        teamName: 'Home',
        isStarter: true,
        isGoalkeeper: false,
        positionGroup: 'att' as const,
      },
    ];

    const priorRows = [
      {
        player_id: 11,
        player_team_id: 10,
        fixture_id: 1,
        updated_at: '2026-02-10T12:00:00Z',
        minutes_played: 90,
        shots_total: 3,
        expected_assists: 0.4,
      },
    ];

    const recentRows = [
      {
        player_id: 11,
        player_team_id: 10,
        fixture_id: 3,
        updated_at: '2026-02-12T12:00:00Z',
        minutes_played: 80,
        shots_total: 2,
        successful_dribbles: 4,
      },
    ];

    const client = createSupabaseMock([
      {
        table: 'player_stats_match',
        kind: 'then',
        match: ({ state }) => state.limit === 448,
        data: priorRows,
      },
      {
        table: 'player_stats_match',
        kind: 'then',
        match: ({ state }) => state.limit === 160,
        data: recentRows,
      },
    ]);

    const out = await __queriesInternals.buildPlayerPacks(client, {
      context: {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      candidates,
      refereeFactorsByTeam: {
        10: { fouls: 1.1, yellow_cards: 1.2, red_cards: 1 },
      },
    });

    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      playerId: 11,
      positionGroup: 'att',
      playerImagePath: '/h11.png',
      refereeFactor: { fouls: 1.1, yellow_cards: 1.2 },
    });
  });

  test('buildRefereeContext uses referee statistics tables for true referee markets', async () => {
    const client = createSupabaseMock([
      {
        table: 'referee_statistics',
        kind: 'maybeSingle',
        data: {
          referee_id: 70,
          matches_count: 18,
          avg_fouls_per_match: 24,
          avg_yellow_cards_per_match: 4.8,
          avg_red_cards_per_match: 0.32,
        },
      },
      {
        table: 'referee_team_statistics',
        kind: 'then',
        data: [
          {
            team_id: 10,
            matches_count: 4,
            avg_fouls_total: 26,
            avg_yellow_cards_total: 5.2,
            avg_red_cards_total: 0.4,
          },
          {
            team_id: 20,
            matches_count: 4,
            avg_fouls_total: 22,
            avg_yellow_cards_total: 4.3,
            avg_red_cards_total: 0.2,
          },
        ],
      },
    ]);

    const out = await __queriesInternals.buildRefereeContext(client, {
      fixtureId: 901,
      leagueId: 39,
      seasonId: 2026,
      date: '2026-03-01T20:00:00Z',
      status: 'NS',
      homeTeamId: 10,
      awayTeamId: 20,
      refereeId: 70,
      refereeCommonName: 'Marco Di Bello',
    });

    expect(out.pack).not.toBeNull();
    expect(out.pack?.refereeName).toBe('Di Bello');
    expect(out.pack?.base.fouls_total).toBe(24);
    expect(out.pack?.teamAdjusted.yellow_cards_total).toBeCloseTo(4.75, 5);
    expect(out.teamFactors[10]?.fouls).toBeGreaterThan(1);
    expect(out.teamFactors[20]?.yellow_cards).toBeLessThan(1);
  });

  test('resolveRefereeDisplayName keeps surname particles and avoids id-like fallback labels', () => {
    expect(__queriesInternals.resolveRefereeDisplayName('Juan de la Cruz')).toBe('de la Cruz');
    expect(__queriesInternals.resolveRefereeDisplayName('Marco Di Bello')).toBe('Di Bello');
    expect(__queriesInternals.resolveRefereeDisplayName(null)).toBe("L'arbitro");
  });

  test('persistPredictionEmissions handles existing rows, legacy fallback and catch warning', async () => {
    const cards = [
      makeCard({ id: 'c1', scope: 'team', marketKey: 'team_shots', teamId: 10, probRaw: 0.6 }),
      makeCard({ id: 'c2', scope: 'match', marketKey: 'match_total_shots', probRaw: 0.58 }),
    ];

    const client = createSupabaseMock([
      {
        table: 'prediction_emissions',
        kind: 'then',
        data: [{ id: 10, card_id: 'c1' }],
      },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [{ id: 11, card_id: 'c2' }],
      },
    ]);

    const out = await __queriesInternals.persistPredictionEmissions(client, 901, cards);
    expect(out.get('c1')).toBe(10);
    expect(out.get('c2')).toBe(11);
    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'emissions_insert' }),
    );
  });
});
