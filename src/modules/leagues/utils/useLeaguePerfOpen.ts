import { useEffect, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

export type LeaguePerfMetricValue = string | number | boolean | null | undefined;
export type LeaguePerfStatus = 'success' | 'empty' | 'error' | 'disabled';

type UseLeaguePerfOpenOptions = {
  analyticsEvent: string;
  enabled?: boolean;
  loading: boolean;
  metrics?: Record<string, LeaguePerfMetricValue>;
  scope: string;
  status: LeaguePerfStatus;
};

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function formatMetricValue(value: Exclude<LeaguePerfMetricValue, null | undefined>) {
  if (typeof value === 'number') return String(Math.round(value));
  if (typeof value === 'string' && /\s/.test(value)) return JSON.stringify(value);
  return String(value);
}

export function formatLeaguePerfSummary(
  openMs: number,
  status: LeaguePerfStatus,
  metrics: Record<string, LeaguePerfMetricValue>,
) {
  const parts = [`openMs=${Math.round(openMs)}`];

  for (const [key, value] of Object.entries(metrics)) {
    if (value === null || value === undefined) continue;
    parts.push(`${key}=${formatMetricValue(value)}`);
  }

  parts.push(`status=${status}`);
  return `perf:open:summary ${parts.join(' ')}`;
}

export function useLeaguePerfOpen({
  analyticsEvent,
  enabled = true,
  loading,
  metrics = {},
  scope,
  status,
}: UseLeaguePerfOpenOptions) {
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
    logger.info(scope, formatLeaguePerfSummary(openMs, status, metrics));
    track(analyticsEvent, payload);
  }, [analyticsEvent, enabled, loading, metrics, scope, status]);
}
