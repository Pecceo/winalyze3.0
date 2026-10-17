import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useQuotesFlow } from '../hooks/useQuotesFlow';

const MATCH_A = {
  id: '10',
  home_team: { id: '1', name: 'Home A' },
  away_team: { id: '2', name: 'Away A' },
  round: '25',
  date: '2026-03-10T20:00:00.000Z',
};

const MATCH_B = {
  id: '11',
  home_team: { id: '3', name: 'Home B' },
  away_team: { id: '4', name: 'Away B' },
  round: '25',
  date: '2026-03-11T20:00:00.000Z',
};

const MARKET_A = { id: '2', name: '1X2', developer_name: 'one_x_two' };
const MARKET_B = { id: '3', name: 'Over/Under 2.5', developer_name: 'ou_25' };

describe('useQuotesFlow (3-card)', () => {
  it('starts with match card active', () => {
    const { result } = renderHook(() => useQuotesFlow());
    expect(result.current.state.activeCard).toBe('match');
    expect(result.current.state.match).toBeNull();
    expect(result.current.state.category).toBeNull();
    expect(result.current.state.market).toBeNull();
  });

  it('advances through match -> category -> market', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
    });
    expect(result.current.state.activeCard).toBe('category');

    act(() => {
      result.current.actions.selectCategory('Partita');
    });
    expect(result.current.state.activeCard).toBe('market');

    act(() => {
      result.current.actions.selectMarket(MARKET_A);
    });
    expect(result.current.state.market?.id).toBe('2');
    expect(result.current.state.activeCard).toBeNull();
  });

  it('reopens completed cards on header click', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
      result.current.actions.selectCategory('Giocatore');
      result.current.actions.selectMarket(MARKET_A);
    });

    act(() => {
      result.current.actions.openCard('match');
    });
    expect(result.current.state.activeCard).toBe('match');

    act(() => {
      result.current.actions.openCard('category');
    });
    expect(result.current.state.activeCard).toBe('category');

    act(() => {
      result.current.actions.openCard('market');
    });
    expect(result.current.state.activeCard).toBe('market');
  });

  it('changing match resets market only', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
      result.current.actions.selectCategory('Squadra');
      result.current.actions.selectMarket(MARKET_A);
    });

    act(() => {
      result.current.actions.selectMatch(MATCH_B);
    });

    expect(result.current.state.match?.id).toBe('11');
    expect(result.current.state.category).toBe('Squadra');
    expect(result.current.state.market).toBeNull();
    expect(result.current.state.activeCard).toBe('category');
  });

  it('changing category resets market', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
      result.current.actions.selectCategory('Partita');
      result.current.actions.selectMarket(MARKET_A);
      result.current.actions.selectCategory('Giocatore');
    });

    expect(result.current.state.category).toBe('Giocatore');
    expect(result.current.state.market).toBeNull();
    expect(result.current.state.activeCard).toBe('market');
  });

  it('does not open locked cards when prerequisites are missing', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.openCard('category');
      result.current.actions.openCard('market');
    });

    expect(result.current.state.activeCard).toBe('match');

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
      result.current.actions.openCard('market');
    });

    expect(result.current.state.activeCard).toBe('category');
  });

  it('sanitizes unavailable match and market selections', () => {
    const { result } = renderHook(() => useQuotesFlow());

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
      result.current.actions.selectCategory('Partita');
      result.current.actions.selectMarket(MARKET_A);
    });

    act(() => {
      result.current.actions.sanitizeSelections({ availableMatchIds: ['11'] });
    });

    expect(result.current.state.match).toBeNull();
    expect(result.current.state.market).toBeNull();
    expect(result.current.state.activeCard).toBe('match');

    act(() => {
      result.current.actions.selectMatch(MATCH_B);
      result.current.actions.selectCategory('Partita');
      result.current.actions.selectMarket(MARKET_B);
      result.current.actions.sanitizeSelections({ availableMarketIds: ['2'] });
    });

    expect(result.current.state.match?.id).toBe('11');
    expect(result.current.state.market).toBeNull();
    expect(result.current.state.activeCard).toBe('market');
  });

  it('persists and hydrates using v2 key', async () => {
    const leagueId = 'serie-a';
    const storageKey = `leagues.quotes.flow.v2:${leagueId}`;
    const getItemMock = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;

    getItemMock.mockResolvedValueOnce(
      JSON.stringify({
        activeCard: 'market',
        match: MATCH_A,
        category: 'Partita',
        market: MARKET_A,
      }),
    );

    const { result } = renderHook(() => useQuotesFlow({ persistSession: true, leagueId }));

    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    expect(result.current.state.match?.id).toBe('10');
    expect(result.current.state.category).toBe('Partita');
    expect(result.current.state.market?.id).toBe('2');

    act(() => {
      result.current.actions.selectMarket(MARKET_B);
    });

    await waitFor(() => expect(setItemMock).toHaveBeenCalled());
    const [savedKey] = setItemMock.mock.calls.at(-1)!;
    expect(savedKey).toBe(storageKey);
  });

  it('separates persisted wizard state by selected season', async () => {
    const leagueId = 'serie-a';
    const seasonId = 2026;
    const storageKey = `leagues.quotes.flow.v2:${leagueId}:season:${seasonId}`;
    const getItemMock = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;

    getItemMock.mockResolvedValueOnce(null);

    const { result } = renderHook(() =>
      useQuotesFlow({ persistSession: true, leagueId, seasonId }),
    );

    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.actions.selectMatch(MATCH_A);
    });

    await waitFor(() => expect(setItemMock).toHaveBeenCalled());
    const [savedKey] = setItemMock.mock.calls.at(-1)!;
    expect(savedKey).toBe(storageKey);
  });
});
