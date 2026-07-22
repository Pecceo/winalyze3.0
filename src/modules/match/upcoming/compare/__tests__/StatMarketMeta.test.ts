import { STAT_MARKET_META } from '../views/StatisticsCompareView';

describe('STAT_MARKET_META league keys', () => {
  test('i gialli usano la media lega "cards"', () => {
    expect(STAT_MARKET_META.yellowCards.leagueKey).toBe('cards');
  });

  test('rossi e parate restano senza media lega', () => {
    expect(STAT_MARKET_META.redCards.leagueKey).toBeUndefined();
    expect(STAT_MARKET_META.saves.leagueKey).toBeUndefined();
  });
});
