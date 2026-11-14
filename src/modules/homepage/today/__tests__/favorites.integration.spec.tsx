import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, waitFor } from '@testing-library/react-native';

import { FAVORITES } from '@/modules/homepage/home/constants';
import { useLeagueFavorites } from '@/modules/homepage/home/hooks/useLeagueFavorites';

import { buildTodaySections } from '../utils/today';

test('hydrates saved IDs with no league input and orders today sections using them', async () => {
  await AsyncStorage.setItem(FAVORITES.STORAGE_KEY, JSON.stringify(['100']));
  const { result } = renderHook(() => useLeagueFavorites([]));
  await waitFor(() => expect(result.current.hydrated).toBe(true));
  expect(result.current.favoriteLeagueIds).toEqual(['100']);
  const sections = buildTodaySections([
    { id: 'a', date: '2026-01-01T10:00:00Z', league: { id: '8', name: 'Priority' } },
    { id: 'b', date: '2026-01-01T11:00:00Z', league: { id: '100', name: 'Favorite' } },
  ], result.current.favoriteLeagueIds);
  expect(sections.map((section) => section.leagueId)).toEqual(['100', '8']);
});
