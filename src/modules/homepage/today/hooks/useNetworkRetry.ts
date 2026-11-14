import { useEffect, useRef } from 'react';

const RETRY_DELAYS = [10_000, 30_000, 60_000] as const;

export function isRecoverableNetworkError(error: Error | null): boolean {
  if (!error) return false;
  const message = error.message;
  if (/unauthori[sz]ed|forbidden|permission|jwt|authentication|\b401\b|\b403\b/i.test(message)) return false;
  return /network request failed|networkerror|failed to fetch|fetch failed|unknownhostexception|unable to resolve host|timed?\s*out|econnreset|econnrefused|enotfound/i.test(message);
}

export function useNetworkRetry({ dayKey, error, isFetching, isActive, refresh }: {
  dayKey: string;
  error: Error | null;
  isFetching: boolean;
  isActive: boolean;
  refresh: () => Promise<void>;
}): void {
  const state = useRef({ dayKey, attempts: 0 });
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (state.current.dayKey !== dayKey) state.current = { dayKey, attempts: 0 };
    if (!error && !isFetching) state.current.attempts = 0;
    if (!isActive || isFetching || !isRecoverableNetworkError(error)) return;
    const delay = RETRY_DELAYS[state.current.attempts];
    if (delay === undefined) return;
    const timer = setTimeout(() => {
      state.current.attempts += 1;
      void refreshRef.current().catch(() => undefined);
    }, delay);
    return () => clearTimeout(timer);
  }, [dayKey, error, isActive, isFetching]);
}
