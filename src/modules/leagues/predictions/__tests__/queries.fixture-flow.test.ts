import { track } from '@/core/analytics';

import { calibratePredictionCards } from '../services/calibratorStore';
import {
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  sortPredictionCards,
} from '../services/engine';
import { getFixturePredictionCards } from '../services/queries';
import { selectFinalPredictions } from '../services/selector';
import { createSupabaseMock, makeCard } from '../test-utils';
import type { PredictionCard } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/engine', () => ({
  generateTeamPredictionCards: jest.fn(),
  generatePlayerPredictionCards: jest.fn(),
  generateRefereePredictionCards: jest.fn(),
  sortPredictionCards: jest.fn((cards: PredictionCard[]) => cards),
}));
jest.mock('../services/calibratorStore', () => ({
  calibratePredictionCards: jest.fn(),
}));
jest.mock('../services/selector', () => ({
  selectFinalPredictions: jest.fn(),
}));

const mkPayload = () => ({
  fixtureId: 111,
  leagueId: 39,
  homeTeam: { id: 10, name: 'Home', logo: null },
  awayTeam: { id: 20, name: 'Away', logo: null },
  referee: null,
});

function setupPredictiveMocks(cards: PredictionCard[]) {
  (sortPredictionCards as jest.Mock)
    .mockReset()
    .mockImplementation((input: PredictionCard[]) => input);
  (calibratePredictionCards as jest.Mock).mockReset().mockResolvedValue({
    cards,
    stats: {
      total: cards.length,
      calibrated: cards.length,
      fallback: 0,
      missing: 0,
      calibratedPct: 1,
      fallbackRate: 0,
    },
  });
  (selectFinalPredictions as jest.Mock)
    .mockReset()
    .mockImplementation((input: PredictionCard[]) => input);
}

describe('queries fixture flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (generateTeamPredictionCards as jest.Mock).mockReset();
    (generatePlayerPredictionCards as jest.Mock).mockReset();
    (generateRefereePredictionCards as jest.Mock).mockReset();
  });

  test('non-final fixture persists emissions and skips settlement', async () => {
    const cards = [
      makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10, prob: 0.63 }),
      makeCard({ id: 't-away', scope: 'team', marketKey: 'team_corners', teamId: 20, prob: 0.6 }),
      makeCard({
        id: 'r-total',
        scope: 'referee',
        marketKey: 'match_total_shots',
        prob: 0.58,
      }),
    ];
    (generateTeamPredictionCards as jest.Mock)
      .mockReturnValueOnce([cards[0]])
      .mockReturnValueOnce([cards[1]]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([cards[2]]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [
          { id: 1001, card_id: 't-home' },
          { id: 1002, card_id: 't-away' },
          { id: 1003, card_id: 'r-total' },
        ],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(3);
    expect(out.every((card) => !card.settledOutcome)).toBe(true);
    expect(track).toHaveBeenCalledWith('Leagues.Predictions.Fixture.Success', expect.any(Object));
    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'settlements_upsert' }),
    );
  });

  test('final fixture settles predictions and persists settlements', async () => {
    const cards = [
      makeCard({
        id: 't-home',
        scope: 'team',
        marketKey: 'team_shots',
        teamId: 10,
        line: 9.5,
        direction: 'over',
      }),
      makeCard({
        id: 'p-home',
        scope: 'player',
        marketKey: 'player_shots',
        teamId: 10,
        entityId: 88,
        line: 2.5,
        direction: 'over',
      }),
    ];
    (generateTeamPredictionCards as jest.Mock)
      .mockReturnValueOnce([cards[0]])
      .mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([cards[1]]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'FT',
        },
      },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [
          { id: 2001, card_id: 't-home' },
          { id: 2002, card_id: 'p-home' },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'maybeSingle',
        data: {
          fixture_id: 111,
          shots_home: 12,
          shots_away: 8,
          shots_on_target_home: 5,
          shots_on_target_away: 2,
          corners_home: 6,
          corners_away: 4,
          fouls_home: 10,
          fouls_away: 14,
          offsides_home: 1,
          offsides_away: 2,
          yellow_cards_home: 2,
          yellow_cards_away: 3,
          red_cards_home: 0,
          red_cards_away: 1,
          tackles_home: 20,
          tackles_away: 18,
          possession_home: 57,
          possession_away: 43,
        },
      },
      {
        table: 'player_stats_match',
        kind: 'then',
        data: [{ player_id: 88, player_team_id: 10, minutes_played: 77, shots_total: 1 }],
      },
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        data: [],
        assert: ({ state }) => {
          const rows = state.upsertValues as Array<{ outcome: string }>;
          expect(rows).toHaveLength(2);
          expect(rows.some((row) => row.outcome === 'win')).toBe(true);
          expect(rows.some((row) => row.outcome === 'loss')).toBe(true);
        },
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(2);
    expect(out[0]?.settledOutcome).toBeDefined();
    expect(out[1]?.settledOutcome).toBeDefined();
  });

  test('final fixture with missing match stats settles as void', async () => {
    const cards = [makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10 })];
    (generateTeamPredictionCards as jest.Mock).mockReturnValueOnce(cards).mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'FT',
        },
      },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [{ id: 3001, card_id: 't-home' }],
      },
      { table: 'match_statistics', kind: 'maybeSingle', data: null },
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        data: [],
        assert: ({ state }) => {
          const rows = state.upsertValues as Array<{ outcome: string }>;
          expect(rows).toEqual(
            expect.arrayContaining([expect.objectContaining({ outcome: 'void' })]),
          );
        },
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out[0]?.settledOutcome).toBe('void');
  });

  test('fallbacks to legacy emission insert when calibration columns are missing', async () => {
    const cards = [makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10 })];
    (generateTeamPredictionCards as jest.Mock).mockReturnValueOnce(cards).mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: null,
        error: { message: 'column "prob_raw" does not exist' },
      },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [{ id: 4001, card_id: 't-home' }],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(1);
    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'emissions_insert' }),
    );
  });

  test('tracks warnings on emissions insert failure and settlements upsert failure', async () => {
    const cards = [makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10 })];
    (generateTeamPredictionCards as jest.Mock).mockReturnValueOnce(cards).mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'FT',
        },
      },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: null,
        error: { message: 'generic insert error' },
      },
      { table: 'match_statistics', kind: 'maybeSingle', data: null },
    ]);

    await getFixturePredictionCards(mkPayload(), { client });

    expect(track).toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'emissions_insert' }),
    );
  });
});
