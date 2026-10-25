// File: src/modules/homepage/home/hooks/useLeagueFavorites.ts
// Hook per la gestione dei campionati preferiti (persistenza locale + derive UI).

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  loadFavoriteLeagueIds,
  saveFavoriteLeagueIds,
  toggleFavoriteLeagueId,
} from '../lib/favorites';
import type { League } from '../types';

// Keep mounted local views in sync (Home and the independent info page).
const favoriteListeners = new Set<(ids: string[]) => void>();

function byLeagueNameAsc(a: League, b: League): number {
  const aName = (a.name ?? '').trim();
  const bName = (b.name ?? '').trim();
  if (aName && bName) {
    const cmp = aName.localeCompare(bName, undefined, { sensitivity: 'base' });
    if (cmp !== 0) return cmp;
  } else if (aName) {
    return -1;
  } else if (bName) {
    return 1;
  }
  return String(a.id).localeCompare(String(b.id));
}

export function useLeagueFavorites(leagues: readonly League[]) {
  const [favoriteLeagueIds, setFavoriteLeagueIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    favoriteListeners.add(setFavoriteLeagueIds);
    return () => {
      favoriteListeners.delete(setFavoriteLeagueIds);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      const ids = await loadFavoriteLeagueIds();
      if (!mounted) return;
      setFavoriteLeagueIds(ids);
      setHydrated(true);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveFavoriteLeagueIds(favoriteLeagueIds);
  }, [favoriteLeagueIds, hydrated]);

  // Do not prune persisted IDs against the current fetch. A partial response or a
  // temporary visibility change must not destroy a legitimate favorite.
  const favoriteLeagueIdSet = useMemo(() => new Set(favoriteLeagueIds), [favoriteLeagueIds]);

  const favoriteLeagues = useMemo(
    () =>
      leagues.filter((league) => favoriteLeagueIdSet.has(String(league.id))).sort(byLeagueNameAsc),
    [leagues, favoriteLeagueIdSet],
  );

  const isFavorite = useCallback(
    (leagueId: string) => favoriteLeagueIdSet.has(String(leagueId)),
    [favoriteLeagueIdSet],
  );

  const toggleFavorite = useCallback(
    (leagueId: string) => {
      const next = toggleFavoriteLeagueId(favoriteLeagueIds, leagueId);
      favoriteListeners.forEach((listener) => listener(next));
    },
    [favoriteLeagueIds],
  );

  return {
    hydrated,
    favoriteLeagueIds,
    favoriteLeagues,
    isFavorite,
    toggleFavorite,
  } as const;
}
