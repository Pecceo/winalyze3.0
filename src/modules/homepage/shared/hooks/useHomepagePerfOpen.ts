import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

type PerfMetricValue = string | number | boolean | null | undefined;

type UseHomepagePerfOpenOptions = {
  analyticsEvent: string;
  enabled?: boolean;
  loading: boolean;
  metrics?: Record<string, PerfMetricValue>;
  scope: string;
  status: string;
};

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function formatMetricValue(value: Exclude<PerfMetricValue, null | undefined>) {
  return typeof value === 'number' ? String(Math.round(value)) : String(value);
}

function formatPerfSummary(
  openMs: number,
  status: string,
  metrics: Record<string, PerfMetricValue>,
) {
  const parts = [`openMs=${Math.round(openMs)}`];
  for (const [key, value] of Object.entries(metrics)) {
    if (value === null || value === undefined) continue;
    parts.push(`${key}=${formatMetricValue(value)}`);
  }
  parts.push(`status=${status}`);
  return `perf:open:summary ${parts.join(' ')}`;
}

export function useHomepagePerfOpen({
  analyticsEvent,
  enabled = true,
  loading,
  metrics = {},
  scope,
  status,
}: UseHomepagePerfOpenOptions) {
  const startRef = useRef(nowMs());
  const loggedRef = useRef(false);
  const [focusCycle, setFocusCycle] = useState(0);

  useFocusEffect(
    useCallback(() => {
      startRef.current = nowMs();
      loggedRef.current = false;
      setFocusCycle((current) => current + 1);
      return undefined;
    }, []),
  );

  useEffect(() => {
    if (!enabled || loading || loggedRef.current) return;

    loggedRef.current = true;
    const openMs = nowMs() - startRef.current;
    const payload = { openMs, ...metrics, status };

    logger.info(scope, 'perf:open', payload);
    logger.info(scope, formatPerfSummary(openMs, status, metrics));
    track(analyticsEvent, payload);
  }, [analyticsEvent, enabled, focusCycle, loading, metrics, scope, status]);
}
