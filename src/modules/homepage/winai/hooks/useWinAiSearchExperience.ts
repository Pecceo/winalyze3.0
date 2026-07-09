import { useCallback, useEffect, useRef, useState } from 'react';

import {
  WINAI_PROGRESS_INTERVAL_MS,
  WINAI_SEARCH_CINEMATIC_MS,
  WINAI_SEARCH_FAST_MS,
} from '../constants';

export type WinAiSearchPhase = 'idle' | 'searching' | 'reveal' | 'ready' | 'error';

type UseWinAiSearchExperienceOptions = {
  initialPhase?: WinAiSearchPhase;
  onSearch: () => Promise<unknown>;
};

const REVEAL_HOLD_MS = 140;

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'La scansione WinAI si è interrotta. Riprova.';
}

export function useWinAiSearchExperience({
  initialPhase = 'idle',
  onSearch,
}: UseWinAiSearchExperienceOptions) {
  const startsReady = initialPhase === 'ready' || initialPhase === 'reveal';
  const [phase, setPhase] = useState<WinAiSearchPhase>(initialPhase);
  const [progress, setProgress] = useState(startsReady ? 1 : 0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchVersion, setSearchVersion] = useState(0);
  const hasRevealedOnce = useRef(startsReady);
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

  const startSearch = useCallback(async () => {
    clearTimers();
    setPhase('searching');
    setProgress(0);
    setErrorMessage(null);
    setSearchVersion((value) => value + 1);

    const cinematic = !hasRevealedOnce.current;
    const total = cinematic ? WINAI_SEARCH_CINEMATIC_MS : WINAI_SEARCH_FAST_MS;

    // Counter finto ma fluido: lineare 0→100% su durata fissa (i dati esistono già).
    const startedAt = Date.now();
    intervalRef.current = setInterval(() => {
      setProgress(Math.min(1, (Date.now() - startedAt) / total));
    }, WINAI_PROGRESS_INTERVAL_MS);

    try {
      await Promise.all([onSearch(), delay(total)]);
      clearTimers();
      setProgress(1);
      // Piccolo hold per far "vedere" il 100%, poi apre.
      timeoutRef.current = setTimeout(() => {
        setPhase(cinematic ? 'reveal' : 'ready');
      }, REVEAL_HOLD_MS);
    } catch (error) {
      clearTimers();
      setProgress(0);
      setPhase('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [clearTimers, onSearch]);

  const confirmReveal = useCallback(() => {
    clearTimers();
    hasRevealedOnce.current = true;
    setPhase('ready');
  }, [clearTimers]);

  const resetToIdle = useCallback(() => {
    clearTimers();
    setPhase('idle');
    setProgress(0);
    setErrorMessage(null);
  }, [clearTimers]);

  const restoreReady = useCallback(() => {
    clearTimers();
    hasRevealedOnce.current = true;
    setPhase('ready');
    setProgress(1);
    setErrorMessage(null);
  }, [clearTimers]);

  return {
    phase,
    progress,
    errorMessage,
    searchVersion,
    startSearch,
    confirmReveal,
    resetToIdle,
    restoreReady,
  };
}
