import { getSupabaseClient } from '@/core/supabase/client';

import { STATISTICS_CATALOG } from '../services/statisticsCatalog';
import {
  contributionValue,
  fetchPlayerStatisticMatches,
  playerMatchFacts,
  reconcileContributions,
} from '../services/statisticsContributions';
import { rankStatistics, type StatisticsRow } from '../services/statisticsDataset';

jest.mock('@/core/supabase/client', () => ({ getSupabaseClient: jest.fn() }));
const metric = STATISTICS_CATALOG.find((m) => m.id === 'player_goals')!;
const identity = {
  id: '537758',
  name: 'Malen',
  image: null,
  role: 27,
  facts: [{ clubId: '1' }, { clubId: '2' }],
} as StatisticsRow;
const raw = (id: number, team: number, goals: number | null) => ({
  player_id: 537758,
  player_team_id: team,
  fixture_id: id,
  goals,
  assists: 1,
  minutes_played: 90,
  rating: 7,
  passes: 10,
  accurate_passes: 8,
  fixture: {
    id,
    status: 'FT',
    date: '2026-12-01',
    home_team_id: 1,
    away_team_id: 2,
    home: { name: 'Home', logo: 'home.png' },
    away: { name: 'Away', logo: 'away.png' },
  },
});
describe('per-match statistic evidence', () => {
  it('retains the historical side, opponent logo, observed zero and unavailable value', () => {
    const facts = playerMatchFacts(
      [raw(1, 1, 2), raw(2, 2, 0), raw(3, 1, null), raw(4, 99, 1)],
      identity,
    );
    expect(facts).toHaveLength(3);
    expect(facts[0]).toMatchObject({
      clubName: 'Home',
      opponent: 'Away',
      opponentImage: 'away.png',
      values: { total_goals: 2, goal_assist: 3 },
    });
    expect(facts[1]).toMatchObject({
      clubName: 'Away',
      opponent: 'Home',
      opponentImage: 'home.png',
      values: { total_goals: 0 },
    });
    expect(facts[2]?.values.total_goals).toBeNull();
    expect(facts[2]?.values.goal_assist).toBeNull();
  });
  it('reconciles totals, per90 and percentages using underlying evidence; detects an equally valued partial average', () => {
    const facts = playerMatchFacts([raw(1, 1, 2), raw(2, 2, 0)], identity);
    const row = rankStatistics(facts, metric, 'average', 'desc')[0]!;
    expect(reconcileContributions(row, facts, metric, 'average')).toBe(true);
    expect(reconcileContributions({ ...row, value: 2 }, facts, metric, 'average')).toBe(false);
    const percent = STATISTICS_CATALOG.find((m) => m.id === 'player_passes_pct')!;
    expect(contributionValue(facts[0]!, percent)).toBe(80);
    const pctRow = rankStatistics(facts, percent, 'average', 'desc')[0]!;
    expect(reconcileContributions(pctRow, facts.slice(0, 1), percent, 'average')).toBe(false);
    const per90 = rankStatistics(facts, metric, 'per90', 'desc')[0]!;
    expect(reconcileContributions(per90, facts, metric, 'per90')).toBe(true);
  });
  it('scopes the query to league, season, player and historical clubs; propagates errors', async () => {
    const builder = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockResolvedValue({ data: [raw(1, 1, 2)], error: null }),
      abortSignal: jest.fn().mockResolvedValue({ data: [], error: null }),
    };
    (getSupabaseClient as jest.Mock).mockReturnValue({ from: () => builder });
    expect(await fetchPlayerStatisticMatches('384', '27895', identity)).toHaveLength(1);
    expect(builder.eq.mock.calls).toEqual([
      ['player_id', 537758],
      ['fixture.league_id', 384],
      ['fixture.season_id', 27895],
    ]);
    expect(builder.in).toHaveBeenCalledWith('player_team_id', [1, 2]);
    expect(builder.range).toHaveBeenCalledWith(0, 999);
    builder.range.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    await expect(fetchPlayerStatisticMatches('384', '27895', identity)).rejects.toThrow('offline');
    const signal = new AbortController().signal;
    builder.range.mockReturnValueOnce(builder);
    await fetchPlayerStatisticMatches('384', '27895', identity, signal);
    expect(builder.abortSignal).toHaveBeenCalledWith(signal);
  });
});
