import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  WINAI_PROGRESS_IDLE_CAP,
  WINAI_PROGRESS_INTERVAL_MS,
  WINAI_SEARCH_MIN_MS,
  WINAI_SEARCH_STAGE_IDS,
} from '../constants';

type WinAiSearchPhase = 'idle' | 'searching' | 'ready' | 'error';

type UseWinAiSearchExperienceOptions = {
  onSearch: () => Promise<unknown>;
};

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'La scansione WinAI si è interrotta. Riprova.';
}

export function useWinAiSearchExperience({ onSearch }: UseWinAiSearchExperienceOptions) {
  const [phase, setPhase] = useState<WinAiSearchPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchVersion, setSearchVersion] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const currentStageId = useMemo(() => {
    if (progress < 0.24) return WINAI_SEARCH_STAGE_IDS[0];
    if (progress < 0.52) return WINAI_SEARCH_STAGE_IDS[1];
    if (progress < 0.8) return WINAI_SEARCH_STAGE_IDS[2];
    return WINAI_SEARCH_STAGE_IDS[3];
  }, [progress]);

  const startSearch = useCallback(async () => {
    clearTimers();
    setPhase('searching');
    setProgress(0.04);
    setErrorMessage(null);
    setSearchVersion((value) => value + 1);

    intervalRef.current = setInterval(() => {
      setProgress((current) => {
        if (current >= WINAI_PROGRESS_IDLE_CAP) return current;
        const next = current + (1 - current) * 0.09;
        return Math.min(next, WINAI_PROGRESS_IDLE_CAP);
      });
    }, WINAI_PROGRESS_INTERVAL_MS);

    try {
      await Promise.all([onSearch(), delay(WINAI_SEARCH_MIN_MS)]);
      clearTimers();
      setProgress(1);
      timeoutRef.current = setTimeout(() => {
        setPhase('ready');
      }, 180);
    } catch (error) {
      clearTimers();
      setProgress(0);
      setPhase('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [clearTimers, onSearch]);

  const resetToIdle = useCallback(() => {
    clearTimers();
    setPhase('idle');
    setProgress(0);
    setErrorMessage(null);
  }, [clearTimers]);

  return {
    phase,
    progress,
    currentStageId,
    errorMessage,
    searchVersion,
    startSearch,
    resetToIdle,
  };
}
