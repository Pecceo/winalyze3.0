import { useEffect, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

export type MatchPerfMetricValue = string | number | boolean | null | undefined;
export type MatchPerfStatus = 'success' | 'empty' | 'error' | 'disabled';

type UseMatchPerfOpenOptions = {
  analyticsEvent: string;
  enabled?: boolean;
  loading: boolean;
  metrics?: Record<string, MatchPerfMetricValue>;
  resetKey?: string | number | null;
  scope: string;
  status: MatchPerfStatus;
};

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function formatMetricValue(value: Exclude<MatchPerfMetricValue, null | undefined>) {
  if (typeof value === 'number') return String(Math.round(value));
  if (typeof value === 'string' && /\s/.test(value)) return JSON.stringify(value);
  return String(value);
}

export function formatMatchPerfSummary(
  openMs: number,
  status: MatchPerfStatus,
  metrics: Record<string, MatchPerfMetricValue>,
) {
  const parts = [`openMs=${Math.round(openMs)}`];

  for (const [key, value] of Object.entries(metrics)) {
    if (value === null || value === undefined) continue;
    parts.push(`${key}=${formatMetricValue(value)}`);
  }

  parts.push(`status=${status}`);
  return `perf:open:summary ${parts.join(' ')}`;
}

export function useMatchPerfOpen({
  analyticsEvent,
  enabled = true,
  loading,
  metrics = {},
  resetKey = null,
  scope,
  status,
}: UseMatchPerfOpenOptions) {
  const startRef = useRef(nowMs());
  const loggedRef = useRef(false);

  useEffect(() => {
    startRef.current = nowMs();
    loggedRef.current = false;
  }, [analyticsEvent, resetKey, scope]);

  useEffect(() => {
    if (!enabled || loading || loggedRef.current) return;

    loggedRef.current = true;
    const openMs = nowMs() - startRef.current;
    const payload = { openMs, ...metrics, status };

    logger.info(scope, 'perf:open', payload);
    logger.info(scope, formatMatchPerfSummary(openMs, status, metrics));
    track(analyticsEvent, payload);
  }, [analyticsEvent, enabled, loading, metrics, scope, status]);
}
