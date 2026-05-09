import { useEffect, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

export type TeamPerfMetricValue = string | number | boolean | null | undefined;
export type TeamPerfStatus = 'success' | 'empty' | 'error' | 'disabled';

type UseTeamPerfOpenOptions = {
  analyticsEvent: string;
  enabled?: boolean;
  loading: boolean;
  metrics?: Record<string, TeamPerfMetricValue>;
  scope: string;
  status: TeamPerfStatus;
};

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function formatMetricValue(value: Exclude<TeamPerfMetricValue, null | undefined>) {
  if (typeof value === 'number') return String(Math.round(value));
  if (typeof value === 'string' && /\s/.test(value)) return JSON.stringify(value);
  return String(value);
}

export function formatTeamPerfSummary(
  openMs: number,
  status: TeamPerfStatus,
  metrics: Record<string, TeamPerfMetricValue>,
) {
  const parts = [`openMs=${Math.round(openMs)}`];

  for (const [key, value] of Object.entries(metrics)) {
    if (value === null || value === undefined) continue;
    parts.push(`${key}=${formatMetricValue(value)}`);
  }

  parts.push(`status=${status}`);
  return `perf:open:summary ${parts.join(' ')}`;
}

export function useTeamPerfOpen({
  analyticsEvent,
  enabled = true,
  loading,
  metrics = {},
  scope,
  status,
}: UseTeamPerfOpenOptions) {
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
    logger.info(scope, formatTeamPerfSummary(openMs, status, metrics));
    track(analyticsEvent, payload);
  }, [analyticsEvent, enabled, loading, metrics, scope, status]);
}
