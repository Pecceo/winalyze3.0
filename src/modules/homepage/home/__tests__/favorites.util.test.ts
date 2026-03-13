import AsyncStorage from '@react-native-async-storage/async-storage';

import { FAVORITES } from '../constants';
import {
  loadFavoriteLeagueIds,
  pruneFavoriteLeagueIds,
  saveFavoriteLeagueIds,
  toggleFavoriteLeagueId,
} from '../lib/favorites';

describe('home favorites util', () => {
  beforeEach(() => {
    (AsyncStorage as { __reset?: () => void }).__reset?.();
  });

  it('stores and reads normalized ids', async () => {
    await saveFavoriteLeagueIds(['1', '2', '1', ' 2 ', '', 'undefined']);

    const result = await loadFavoriteLeagueIds();
    expect(result).toEqual(['1', '2']);
  });

  it('returns [] on invalid json payload', async () => {
    await AsyncStorage.setItem(FAVORITES.STORAGE_KEY, '{');

    const result = await loadFavoriteLeagueIds();
    expect(result).toEqual([]);
  });

  it('toggles a league id in memory', () => {
    const afterAdd = toggleFavoriteLeagueId([], '5');
    expect(afterAdd).toEqual(['5']);

    const afterRemove = toggleFavoriteLeagueId(afterAdd, '5');
    expect(afterRemove).toEqual([]);
  });

  it('prunes ids that are no longer valid', () => {
    const pruned = pruneFavoriteLeagueIds(['1', '2', '1', '3'], new Set(['2', '3']));
    expect(pruned).toEqual(['2', '3']);
  });
});
