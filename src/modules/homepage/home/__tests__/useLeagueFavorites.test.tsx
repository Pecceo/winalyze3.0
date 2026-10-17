import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useLeagueFavorites } from '../hooks/useLeagueFavorites';
import { loadFavoriteLeagueIds, saveFavoriteLeagueIds } from '../lib/favorites';

const leagues = [
  { id: '1', name: 'Premier League', country: 'England' },
  { id: '2', name: 'Serie A', country: 'Italy' },
  { id: '3', name: 'Bundesliga', country: 'Germany' },
];

describe('home/useLeagueFavorites hook', () => {
  beforeEach(() => {
    (AsyncStorage as { __reset?: () => void }).__reset?.();
  });

  it('hydrates favorites and derives favorite leagues ordered by name', async () => {
    await saveFavoriteLeagueIds(['2', '1']);

    const { result } = renderHook(() => useLeagueFavorites(leagues));

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    expect(result.current.favoriteLeagueIds).toEqual(['2', '1']);
    expect(result.current.favoriteLeagues.map((league) => league.id)).toEqual(['1', '2']);
  });

  it('toggles favorite and persists to storage', async () => {
    const { result } = renderHook(() => useLeagueFavorites(leagues));

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.toggleFavorite('3');
    });
    await waitFor(() => expect(result.current.favoriteLeagueIds).toEqual(['3']));
    await waitFor(async () => {
      const saved = await loadFavoriteLeagueIds();
      expect(saved).toEqual(['3']);
    });

    act(() => {
      result.current.toggleFavorite('3');
    });
    await waitFor(() => expect(result.current.favoriteLeagueIds).toEqual([]));
  });

  it('does not erase persisted favorites while leagues are still loading', async () => {
    await saveFavoriteLeagueIds(['2']);

    let currentLeagues: typeof leagues = [];
    const { result, rerender } = renderHook(() => useLeagueFavorites(currentLeagues));

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    expect(result.current.favoriteLeagueIds).toEqual(['2']);
    await waitFor(async () => {
      const saved = await loadFavoriteLeagueIds();
      expect(saved).toEqual(['2']);
    });

    currentLeagues = leagues;
    rerender({});

    await waitFor(() => {
      expect(result.current.favoriteLeagues.map((league) => league.id)).toEqual(['2']);
    });
  });

  it('prunes stale ids that are not present in leagues', async () => {
    await saveFavoriteLeagueIds(['999', '2']);

    const { result } = renderHook(() =>
      useLeagueFavorites([{ id: '2', name: 'Serie A', country: 'Italy' }]),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await waitFor(() => expect(result.current.favoriteLeagueIds).toEqual(['2']));
  });

  it('prunes removed leagues during the rerender that changes the available set', async () => {
    await saveFavoriteLeagueIds(['1', '2']);
    let currentLeagues = leagues;
    const { result, rerender } = renderHook(() => useLeagueFavorites(currentLeagues));

    await waitFor(() => expect(result.current.hydrated).toBe(true));
    expect(result.current.favoriteLeagueIds).toEqual(['1', '2']);

    currentLeagues = [leagues[1]];
    rerender({});

    expect(result.current.favoriteLeagueIds).toEqual(['2']);
  });
});
