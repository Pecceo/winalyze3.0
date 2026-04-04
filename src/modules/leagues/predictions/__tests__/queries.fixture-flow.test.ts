import { track } from '@/core/analytics';

import { calibratePredictionCards } from '../services/calibratorStore';
import {
  generateMatchPredictionCards,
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
  generateMatchPredictionCards: jest.fn(),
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
  referee: { id: 77, commonName: 'Ref A' },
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
    (generateMatchPredictionCards as jest.Mock).mockReset();
  });

  test('non-final fixture persists diversified emissions and skips settlement', async () => {
    const cards = [
      makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10, prob: 0.63 }),
      makeCard({ id: 'p-home', scope: 'player', marketKey: 'player_key_passes', teamId: 10 }),
      makeCard({ id: 'r-ref', scope: 'referee', marketKey: 'ref_match_fouls', prob: 0.58 }),
      makeCard({ id: 'm-total', scope: 'match', marketKey: 'match_total_shots', prob: 0.6 }),
    ];
    (generateTeamPredictionCards as jest.Mock)
      .mockReturnValueOnce([cards[0]])
      .mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([cards[1]]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([cards[2]]);
    (generateMatchPredictionCards as jest.Mock).mockReturnValue([cards[3]]);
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
          referee_id: 77,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
      { table: 'referee_statistics', kind: 'maybeSingle', data: null },
      { table: 'referee_team_statistics', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'player_stats_match', kind: 'then', data: [] },
      { table: 'player_stats_match', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        assert: ({ state }) => {
          const rows = state.insertValues as Array<{ scope: string }>;
          expect(rows.some((row) => row.scope === 'match')).toBe(true);
          expect(rows.some((row) => row.scope === 'referee')).toBe(true);
        },
        data: [
          { id: 1001, card_id: 't-home' },
          { id: 1002, card_id: 'p-home' },
          { id: 1003, card_id: 'r-ref' },
          { id: 1004, card_id: 'm-total' },
        ],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(4);
    expect(out.every((card) => !card.settledOutcome)).toBe(true);
    expect(track).toHaveBeenCalledWith('Leagues.Predictions.Fixture.Success', expect.any(Object));
  });

  test('final fixture settles match and referee scopes separately', async () => {
    const cards = [
      makeCard({ id: 'r-ref', scope: 'referee', marketKey: 'ref_match_fouls', line: 24.5 }),
      makeCard({ id: 'm-total', scope: 'match', marketKey: 'match_total_shots', line: 21.5 }),
    ];
    (generateTeamPredictionCards as jest.Mock).mockReturnValue([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([cards[0]]);
    (generateMatchPredictionCards as jest.Mock).mockReturnValue([cards[1]]);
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
          referee_id: 77,
          date: '2026-02-10T18:00:00Z',
          status: 'FT',
        },
      },
      {
        table: 'referee_statistics',
        kind: 'maybeSingle',
        data: {
          referee_id: 77,
          matches_count: 20,
          avg_fouls_per_match: 25,
          avg_yellow_cards_per_match: 4.8,
          avg_red_cards_per_match: 0.3,
        },
      },
      { table: 'referee_team_statistics', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'fixtures', kind: 'then', data: [] },
      { table: 'lineups', kind: 'then', data: [] },
      { table: 'player_general_stats_per90', kind: 'then', data: [] },
      { table: 'player_stats_match', kind: 'then', data: [] },
      { table: 'player_stats_match', kind: 'then', data: [] },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [
          { id: 2001, card_id: 'r-ref' },
          { id: 2002, card_id: 'm-total' },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'maybeSingle',
        data: {
          fixture_id: 111,
          shots_home: 12,
          shots_away: 11,
          fouls_home: 13,
          fouls_away: 12,
          yellow_cards_home: 3,
          yellow_cards_away: 2,
          red_cards_home: 0,
          red_cards_away: 0,
        },
      },
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        assert: ({ state }) => {
          const rows = state.upsertValues as Array<{ outcome: string }>;
          expect(rows).toHaveLength(2);
          expect(rows.every((row) => row.outcome === 'win')).toBe(true);
        },
        data: [],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(2);
    expect(out[0]?.settledOutcome).toBe('win');
    expect(out[1]?.settledOutcome).toBe('win');
  });
});
