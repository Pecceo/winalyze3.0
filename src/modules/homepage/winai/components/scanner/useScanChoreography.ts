// File: src/modules/homepage/winai/components/scanner/useScanChoreography.ts
// Descrizione: Animazioni del palco "scanner del valore": opacità dei layer per fase
// (hero idle / console di scansione / reveal), rotazione continua del radar e "ping" al reveal.

import { useCallback, useEffect, useMemo } from 'react';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type WinAiScanPhase = 'idle' | 'searching' | 'reveal' | 'ready' | 'error';

export type WinAiScanValues = {
  heroCopy: SharedValue<number>; // titolo + sottotitolo + CTA "avvia" (idle)
  scanning: SharedValue<number>; // metriche + checklist (searching)
  dossier: SharedValue<number>; // conteggio + frase + CTA "mostra" (reveal)
  ctaSearch: SharedValue<number>;
  ctaReveal: SharedValue<number>;
  sweep: SharedValue<number>; // rotazione radar (deg, loop continuo)
  radarActive: SharedValue<number>; // intensità del radar (0..1)
  ping: SharedValue<number>; // impulso che si espande al reveal (0..1, loop)
};

type Args = { phase: WinAiScanPhase; searchVersion: number };

export function useScanChoreography({ phase, searchVersion }: Args) {
  const reduceMotion = useReducedMotion();
  const heroCopy = useSharedValue(0);
  const scanning = useSharedValue(0);
  const dossier = useSharedValue(0);
  const ctaSearch = useSharedValue(0);
  const ctaReveal = useSharedValue(0);
  const sweep = useSharedValue(0);
  const radarActive = useSharedValue(0.35);
  const ping = useSharedValue(0);
  const s = useMemo<WinAiScanValues>(
    () => ({
      heroCopy,
      scanning,
      dossier,
      ctaSearch,
      ctaReveal,
      sweep,
      radarActive,
      ping,
    }),
    [ctaReveal, ctaSearch, dossier, heroCopy, ping, radarActive, scanning, sweep],
  );

  const set = useCallback(
    (sv: SharedValue<number>, value: number, duration = 280, delay = 0) => {
      if (reduceMotion) {
        sv.value = value;
        return;
      }
      const animation = withTiming(value, { duration, easing: Easing.out(Easing.cubic) });
      sv.value = delay > 0 ? withDelay(delay, animation) : animation;
    },
    [reduceMotion],
  );

  // Rotazione continua del radar.
  useEffect(() => {
    if (reduceMotion) {
      s.sweep.value = 0;
      return;
    }
    s.sweep.value = withRepeat(
      withTiming(360, { duration: 2600, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(s.sweep);
  }, [reduceMotion, s.sweep]);

  useEffect(() => {
    if (phase === 'idle') {
      cancelAnimation(s.ping);
      s.ping.value = 0;
      set(s.scanning, 0, 200);
      set(s.dossier, 0, 200);
      set(s.ctaReveal, 0, 160);
      set(s.radarActive, 0.4, 400);
      set(s.heroCopy, 1, 300, reduceMotion ? 0 : 340);
      set(s.ctaSearch, 1, 300, reduceMotion ? 0 : 520);
      return;
    }

    if (phase === 'searching') {
      cancelAnimation(s.ping);
      s.ping.value = 0;
      set(s.heroCopy, 0, 200);
      set(s.ctaSearch, 0, 180);
      set(s.dossier, 0, 160);
      set(s.ctaReveal, 0, 120);
      set(s.radarActive, 1, 300);
      set(s.scanning, 1, 320, reduceMotion ? 0 : 160);
      return;
    }

    if (phase === 'reveal') {
      set(s.scanning, 0, 260);
      set(s.radarActive, 0.7, 300);
      set(s.dossier, 1, 380, reduceMotion ? 0 : 160);
      set(s.ctaReveal, 1, 320, reduceMotion ? 0 : 640);
      if (reduceMotion) {
        s.ping.value = 0;
      } else {
        s.ping.value = withRepeat(
          withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }),
          -1,
          false,
        );
      }
      return;
    }

    // ready / error
    cancelAnimation(s.ping);
    s.ping.value = 0;
    set(s.heroCopy, 0, 200);
    set(s.scanning, 0, 200);
    set(s.dossier, 0, 200);
    set(s.ctaSearch, 0, 200);
    set(s.ctaReveal, 0, 200);
  }, [phase, reduceMotion, s, searchVersion, set]);

  return { s, reduceMotion };
}
