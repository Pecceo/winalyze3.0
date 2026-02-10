// File: src/modules/match/upcoming/combined-formations/hooks/usePredictions.ts
// Descrizione: Hook per generare predizioni testuali a partire dallo stato corrente.
// Responsabilità: Orchestrare la generazione e lo stato di loading.
// Utilizzo: Usato dallo screen del modulo.

// Import librerie di base
import { useCallback, useEffect, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';

// Import componenti/moduli interni
import type { AggregatedPlayerStats, PlayerView, StatType } from '../types';
import { generatePredictions } from '../utils/predictions';

export function usePredictions() {
  const [predictions, setPredictions] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(
    () => () => {
      isMountedRef.current = false;
    },
    [],
  );

  const run = useCallback(
    async (
      allPlayers: PlayerView[],
      home: PlayerView[],
      away: PlayerView[],
      matchData: { home_team_id: string | number; away_team_id: string | number },
      statsMap: AggregatedPlayerStats,
      statType: StatType,
      isX90: boolean,
    ) => {
      if (!isMountedRef.current) return;
      setIsGenerating(true);
      setHasRun(true);
      try {
        track('Match.PreMatch.Combined.Predictions.Run', {
          players: allPlayers.length,
          home: home.length,
          away: away.length,
          statType,
          isX90,
        });
        const texts = generatePredictions(
          allPlayers,
          home,
          away,
          matchData,
          statsMap,
          statType,
          isX90,
        );
        if (isMountedRef.current) {
          setPredictions(texts);
        }
      } finally {
        if (isMountedRef.current) {
          setIsGenerating(false);
        }
      }
    },
    [],
  );

  return { predictions, isGenerating, hasRun, run } as const;
}
