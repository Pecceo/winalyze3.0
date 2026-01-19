// File: useResponsiveDotSize.ts
// Scopo: fornire una dimensione adattiva per il "dot" del giocatore.
// Motivazione: su schermi piccoli ridurre il diametro evita sovrapposizioni, con aggiornamento reattivo al resize.
// Implementazione: usa useWindowDimensions per ascoltare i cambi di viewport e PixelRatio per arrotondare in sicurezza.

import { useMemo } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';

export function useResponsiveDotSize(baseSize: number = 36): number {
  const { width: windowWidth } = useWindowDimensions();

  return useMemo(() => {
    const width = windowWidth || 400;
    let size = baseSize;
    // Soglie semplici: molto piccolo <340, piccolo <380
    if (width < 340) size = baseSize - 8;
    else if (width < 380) size = baseSize - 4;
    size = Math.round(PixelRatio.roundToNearestPixel(size));
    return Math.max(24, size);
  }, [baseSize, windowWidth]);
}
