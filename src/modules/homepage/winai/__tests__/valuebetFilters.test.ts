import type { WinAiValuebetRow } from '../services/schemas';
import {
  filterWinAiValuebets,
  listWinAiLeagues,
  listWinAiValuebetDateOptions,
} from '../services/valuebetFilters';

const makeRow = (overrides: Partial<WinAiValuebetRow>): WinAiValuebetRow => ({
  id: '1',
  fixtureId: 1,
  leagueId: 10,
  marketId: 20,
  oddId: null,
  marketKey: 'match_total_shots',
  selectionKey: 'over',
  total: 2.5,
  odd: 2,
  outcome: 'pending',
  createdAt: '2026-04-10T10:00:00.000Z',
  kickoffAt: '2026-04-10T12:00:00.000Z',
  fixtureLabel: 'Alpha vs Beta',
  homeTeam: 'Alpha',
  awayTeam: 'Beta',
  homeTeamLogo: null,
  awayTeamLogo: null,
  leagueName: 'Serie A',
  leagueLogo: null,
  marketLabel: 'Shots',
  calibrationRunId: 2,
  modelProbability: 0.7,
  expectedValue: 0.2,
  edge: 0.05,
  confidenceScore: 0.8,
  ...overrides,
});

describe('winai valuebet filters', () => {
  it('lists unique leagues in alphabetical order', () => {
    const leagues = listWinAiLeagues([
      makeRow({ id: '1', leagueName: 'Serie A' }),
      makeRow({ id: '2', leagueName: 'Bundesliga' }),
      makeRow({ id: '3', leagueName: 'Serie A' }),
    ]);

    expect(leagues).toEqual(['Bundesliga', 'Serie A']);
  });

  it('filters by league, time and odds then sorts by odd ascending', () => {
    const rows = [
      makeRow({ id: 'a', leagueName: 'Serie A', odd: 2.6, kickoffAt: '2026-04-20T12:00:00.000Z' }),
      makeRow({ id: 'b', leagueName: 'Serie A', odd: 1.9, kickoffAt: '2026-04-21T12:00:00.000Z' }),
      makeRow({ id: 'c', leagueName: 'La Liga', odd: 1.7, kickoffAt: '2026-04-21T12:00:00.000Z' }),
      makeRow({ id: 'd', leagueName: 'Serie A', odd: 3.3, kickoffAt: '2026-05-20T12:00:00.000Z' }),
    ];

    const filtered = filterWinAiValuebets(
      rows,
      {
        league: 'Serie A',
        timeRange: '7d',
        oddsRange: 'balanced',
        value: 'all',
        sort: 'odd_asc',
      },
      Date.parse('2026-04-20T10:00:00.000Z'),
    );

    expect(filtered.map((row) => row.id)).toEqual(['b']);
  });

  it('builds future day options and filters by a specific fixture day', () => {
    const rows = [
      makeRow({ id: 'past', kickoffAt: '2026-04-19T12:00:00.000Z' }),
      makeRow({ id: 'today', kickoffAt: '2026-04-20T12:00:00.000Z' }),
      makeRow({ id: 'tomorrow', kickoffAt: '2026-04-21T12:00:00.000Z' }),
    ];
    const nowMs = Date.parse('2026-04-20T10:00:00.000Z');

    expect(listWinAiValuebetDateOptions(rows, nowMs).map((option) => option.dateKey)).toEqual([
      '2026-04-20',
      '2026-04-21',
    ]);

    const filtered = filterWinAiValuebets(
      rows,
      {
        league: 'all',
        timeRange: 'date:2026-04-21',
        oddsRange: 'all',
        value: 'all',
        sort: 'kickoff_near',
      },
      nowMs,
    );

    expect(filtered.map((row) => row.id)).toEqual(['tomorrow']);
  });

  it('sorts by kickoff closest to the current time by default', () => {
    const rows = [
      makeRow({ id: 'late', kickoffAt: '2026-04-17T20:00:00.000Z' }),
      makeRow({ id: 'near', kickoffAt: '2026-04-17T12:10:00.000Z' }),
      makeRow({ id: 'past', kickoffAt: '2026-04-17T11:30:00.000Z' }),
    ];

    const filtered = filterWinAiValuebets(
      rows,
      {
        league: 'all',
        timeRange: 'all',
        oddsRange: 'all',
        value: 'all',
        sort: 'kickoff_near',
      },
      Date.parse('2026-04-17T12:06:00.000Z'),
    );

    expect(filtered.map((row) => row.id)).toEqual(['near', 'late', 'past']);
  });

  it('sorts by value score descending', () => {
    const rows = [
      makeRow({ id: 'low', edge: 0.01, expectedValue: 0.02, confidenceScore: 0.2 }),
      makeRow({ id: 'high', edge: 0.14, expectedValue: 0.24, confidenceScore: 0.95 }),
      makeRow({ id: 'mid', edge: 0.06, expectedValue: 0.1, confidenceScore: 0.6 }),
    ];

    const filtered = filterWinAiValuebets(
      rows,
      {
        league: 'all',
        timeRange: 'all',
        oddsRange: 'all',
        value: 'all',
        sort: 'value_desc',
      },
      Date.parse('2026-04-10T10:00:00.000Z'),
    );

    expect(filtered.map((row) => row.id)).toEqual(['high', 'mid', 'low']);
  });
});
