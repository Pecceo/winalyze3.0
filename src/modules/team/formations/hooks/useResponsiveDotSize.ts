// File: useResponsiveDotSize.ts
// Scopo: fornire una dimensione adattiva per il "dot" del giocatore
// Motivazione: su schermi piccoli ridurre il diametro evita sovrapposizioni.
// Implementazione: accesso dinamico a Dimensions/PixelRatio via require (evita problemi typings).

import { useMemo } from 'react';

export function useResponsiveDotSize(baseSize: number = 36): number {
  return useMemo(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const rn = require('react-native');
      const width: number = rn?.Dimensions?.get?.('window')?.width ?? 400;
      let size = baseSize;
      // Soglie semplici: molto piccolo <340, piccolo <380
      if (width < 340) size = baseSize - 8;
      else if (width < 380) size = baseSize - 4;
      const roundFn = rn?.PixelRatio?.roundToNearestPixel;
      if (typeof roundFn === 'function') {
        size = Math.round(roundFn(size));
      }
      return Math.max(24, size);
    } catch {
      return baseSize; // fallback sicuro
    }
  }, [baseSize]);
}
