// File: src/modules/homepage/home/lib/recents.ts
// Utilità per gestire le ricerche recenti (persistenza AsyncStorage)

import AsyncStorage from '@react-native-async-storage/async-storage';

import { SEARCH } from '../constants';

export async function loadRecents(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SEARCH.RECENTS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as string[]) : [];
  } catch {
    return [];
  }
}

export async function addRecent(query: string): Promise<void> {
  try {
    const q = (query ?? '').trim();
    if (!q || q.length < SEARCH.MIN_CHARS) return;
    const current = await loadRecents();
    const next = [q, ...current.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
      0,
      SEARCH.RECENTS_MAX,
    );
    await AsyncStorage.setItem(SEARCH.RECENTS_KEY, JSON.stringify(next));
  } catch {
    // no-op
  }
}

export async function clearRecents(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SEARCH.RECENTS_KEY);
  } catch {
    // no-op
  }
}
