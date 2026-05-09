import { useEffect, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

export type PlayerPerfMetricValue = string | number | boolean | null | undefined;
export type PlayerPerfStatus = 'success' | 'empty' | 'error' | 'disabled';

type UsePlayerPerfOpenOptions = {
  analyticsEvent: string;
  enabled?: boolean;
  loading: boolean;
  metrics?: Record<string, PlayerPerfMetricValue>;
  scope: string;
  status: PlayerPerfStatus;
};

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function formatMetricValue(value: Exclude<PlayerPerfMetricValue, null | undefined>) {
  if (typeof value === 'number') return String(Math.round(value));
  if (typeof value === 'string' && /\s/.test(value)) return JSON.stringify(value);
  return String(value);
}

export function formatPlayerPerfSummary(
  openMs: number,
  status: PlayerPerfStatus,
  metrics: Record<string, PlayerPerfMetricValue>,
) {
  const parts = [`openMs=${Math.round(openMs)}`];

  for (const [key, value] of Object.entries(metrics)) {
    if (value === null || value === undefined) continue;
    parts.push(`${key}=${formatMetricValue(value)}`);
  }

  parts.push(`status=${status}`);
  return `perf:open:summary ${parts.join(' ')}`;
}

export function usePlayerPerfOpen({
  analyticsEvent,
  enabled = true,
  loading,
  metrics = {},
  scope,
  status,
}: UsePlayerPerfOpenOptions) {
  const startRef = useRef(nowMs());
  const loggedRef = useRef(false);

  useEffect(() => {
    startRef.current = nowMs();
    loggedRef.current = false;
  }, [analyticsEvent, scope]);

  useEffect(() => {
    if (!enabled || loading || loggedRef.current) return;

    loggedRef.current = true;
    const openMs = nowMs() - startRef.current;
    const payload = { openMs, ...metrics, status };

    logger.info(scope, 'perf:open', payload);
    logger.info(scope, formatPlayerPerfSummary(openMs, status, metrics));
    track(analyticsEvent, payload);
  }, [analyticsEvent, enabled, loading, metrics, scope, status]);
}
