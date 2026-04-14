// File: src/modules/homepage/home/lib/favorites.ts
// Utility per gestire persistenza e normalizzazione dei campionati preferiti.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

import { FAVORITES } from '../constants';

const toNormalizedId = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const id = String(value).trim();
  if (!id) return null;
  if (id === 'null' || id === 'undefined') return null;
  return id;
};

export function normalizeFavoriteLeagueIds(ids: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];

  ids.forEach((value) => {
    const id = toNormalizedId(value);
    if (!id || seen.has(id)) return;
    seen.add(id);
    next.push(id);
  });

  return next;
}

export function pruneFavoriteLeagueIds(
  ids: readonly string[],
  validLeagueIds: ReadonlySet<string>,
): string[] {
  return normalizeFavoriteLeagueIds(ids).filter((id) => validLeagueIds.has(id));
}

export function toggleFavoriteLeagueId(ids: readonly string[], leagueId: string): string[] {
  const normalized = normalizeFavoriteLeagueIds(ids);
  const target = toNormalizedId(leagueId);
  if (!target) return normalized;

  if (normalized.includes(target)) {
    return normalized.filter((id) => id !== target);
  }

  return [...normalized, target];
}

export async function loadFavoriteLeagueIds(): Promise<string[]> {
  return withBestEffortFallback(
    async () => {
      const raw = await AsyncStorage.getItem(FAVORITES.STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? normalizeFavoriteLeagueIds(parsed) : [];
    },
    {
      fallback: [],
      onFailure: (error) => {
        logger.warn('homepage.home.favorites.load_failed', { error });
      },
    },
  );
}

export async function saveFavoriteLeagueIds(ids: readonly string[]): Promise<void> {
  await runBestEffort(
    async () => {
      const normalized = normalizeFavoriteLeagueIds(ids);
      await AsyncStorage.setItem(FAVORITES.STORAGE_KEY, JSON.stringify(normalized));
    },
    (error) => {
      logger.warn('homepage.home.favorites.save_failed', { error });
    },
  );
}
