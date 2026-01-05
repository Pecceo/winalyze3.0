// File: src/modules/team/formations/hooks/useDebouncedLoading.ts
// Descrizione: Hook per "caricamento calmo". Ritarda l'esposizione di true
// finché lo stato di loading non persiste per almeno delay ms.
// Responsabilità: Evitare flicker dello spinner su fetch molto rapidi.
// Utilizzo: const calmLoading = useDebouncedLoading(isLoading, 200);

import { useEffect, useRef, useState } from 'react';

export function useDebouncedLoading(loading: boolean, delayMs: number = 200): boolean {
  const [calm, setCalm] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (loading) {
      // Avvia timer: se persiste oltre delay, mostra loading.
      timerRef.current = setTimeout(() => setCalm(true), delayMs);
    } else {
      // Reset immediato quando termina il loading.
      setCalm(false);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [loading, delayMs]);

  return calm && loading;
}
