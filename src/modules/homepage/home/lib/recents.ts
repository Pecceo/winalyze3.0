// File: src/modules/homepage/home/lib/recents.ts
// Utilità per gestire le ricerche recenti (persistenza AsyncStorage)

import AsyncStorage from '@react-native-async-storage/async-storage';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

import { SEARCH } from '../constants';

export async function loadRecents(): Promise<string[]> {
  return withBestEffortFallback(
    async () => {
      const raw = await AsyncStorage.getItem(SEARCH.RECENTS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? (arr as string[]) : [];
    },
    {
      fallback: [],
      onFailure: (error) => {
        logger.warn('homepage.home.recents.load_failed', { error });
      },
    },
  );
}

export async function addRecent(query: string): Promise<void> {
  const q = (query ?? '').trim();
  if (!q || q.length < SEARCH.MIN_CHARS) return;

  await runBestEffort(
    async () => {
      const current = await loadRecents();
      const next = [q, ...current.filter((value) => value.toLowerCase() !== q.toLowerCase())].slice(
        0,
        SEARCH.RECENTS_MAX,
      );
      await AsyncStorage.setItem(SEARCH.RECENTS_KEY, JSON.stringify(next));
    },
    (error) => {
      logger.warn('homepage.home.recents.save_failed', { error, query: q });
    },
  );
}

export async function clearRecents(): Promise<void> {
  await runBestEffort(
    async () => {
      await AsyncStorage.removeItem(SEARCH.RECENTS_KEY);
    },
    (error) => {
      logger.warn('homepage.home.recents.clear_failed', { error });
    },
  );
}
