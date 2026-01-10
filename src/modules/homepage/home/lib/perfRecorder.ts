// Utility per raccogliere metriche di performance della Home in ambiente web.
// Salva in localStorage e mantiene una copia in memoria per accesso rapido da console.

import { Platform } from 'react-native';

const STORAGE_KEY = 'homePerfMetrics';

type MetricType = 'tti' | 'search';

type BaseMetric = {
  ts: number; // epoch ms
  type: MetricType;
};

export type TtiMetric = BaseMetric & {
  type: 'tti';
  ttiMs: number;
  leaguesCount: number;
};

export type SearchMetric = BaseMetric & {
  type: 'search';
  durationMs: number;
  queryLength: number;
  resultsCount: number;
};

export type HomePerfMetric = TtiMetric | SearchMetric;

// Manteniamo una reference globale (solo web) per ispezione rapida in console.
if (typeof global !== 'undefined' && Platform.OS === 'web') {
  (global as unknown as Record<string, unknown>).__HOME_PERF_METRICS__ =
    (global as unknown as Record<string, unknown>).__HOME_PERF_METRICS__ ?? [];
}

export function recordHomePerfMetric(metric: Omit<TtiMetric, 'ts'>): void;
export function recordHomePerfMetric(metric: Omit<SearchMetric, 'ts'>): void;
export function recordHomePerfMetric(metric: Omit<HomePerfMetric, 'ts'>) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  const withTs: HomePerfMetric = { ...metric, ts: Date.now() } as HomePerfMetric;

  try {
    const existingRaw = window.localStorage.getItem(STORAGE_KEY);
    const existing: HomePerfMetric[] = existingRaw ? JSON.parse(existingRaw) : [];
    const next = [...existing, withTs];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    const globalStore = global as unknown as { __HOME_PERF_METRICS__?: HomePerfMetric[] };
    if (Array.isArray(globalStore.__HOME_PERF_METRICS__)) {
      globalStore.__HOME_PERF_METRICS__.push(withTs);
    }
  } catch (error) {
    // Non deve mai rompere il runtime: logga in modo sicuro.
    console.warn('recordHomePerfMetric:error', (error as Error)?.message);
  }
}

export function clearHomePerfMetrics() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    const globalStore = global as unknown as { __HOME_PERF_METRICS__?: HomePerfMetric[] };
    if (Array.isArray(globalStore.__HOME_PERF_METRICS__)) {
      globalStore.__HOME_PERF_METRICS__.length = 0;
    }
  } catch {
    // ignore
  }
}

export function getHomePerfMetrics(): HomePerfMetric[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return [];
  try {
    const existingRaw = window.localStorage.getItem(STORAGE_KEY);
    return existingRaw ? (JSON.parse(existingRaw) as HomePerfMetric[]) : [];
  } catch {
    return [];
  }
}

// Espone helper su global per uso da console in web.
if (typeof global !== 'undefined' && Platform.OS === 'web') {
  const g = global as unknown as Record<string, unknown>;
  g.getHomePerfMetrics = getHomePerfMetrics;
  g.clearHomePerfMetrics = clearHomePerfMetrics;
}
