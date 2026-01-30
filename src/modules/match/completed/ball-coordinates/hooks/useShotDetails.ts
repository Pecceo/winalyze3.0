// File: src/modules/match/completed/ball-coordinates/hooks/useShotDetails.ts
// Scopo: gestire stato apertura/chiusura modal e dati arricchiti per un tiro selezionato.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { mapShotDetails } from '../utils/shots';

export function useShotDetails(fixtureId: string | number) {
  const theme = useAppTheme();
  const announceA11y = (msg: string) => AccessibilityInfo?.announceForAccessibility?.(msg);
  const [visible, setVisible] = useState(false);
  const [shot, setShot] = useState<BallCoordinateShot | null>(null);

  useEffect(() => {
    setVisible(false);
    setShot(null);
  }, [fixtureId]);

  const open = useCallback(
    (s: BallCoordinateShot) => {
      setShot(s);
      setVisible(true);
      track('Match.Completed.BallCoordinates.Modal.Opened', {
        fixtureId: String(fixtureId),
        shotId: String(s.id),
      });
      // Annuncio a11y (modal aperta)
      const details = mapShotDetails(s, theme);
      const base = bc('a11y.modalOpened', 'Dettagli tiro aperti');
      const msg = details?.labels.outcome ? `${base}: ${details.labels.outcome}` : base;
      setTimeout(() => announceA11y(msg), 0);
    },
    [fixtureId],
  );

  const close = useCallback(() => {
    setVisible(false);
    if (!shot) return;

    track('Match.Completed.BallCoordinates.Modal.Closed', {
      fixtureId: String(fixtureId),
      shotId: String(shot.id),
    });
    setShot(null);
    // Annuncio a11y (modal chiusa)
    const msg = bc('a11y.modalClosed', 'Dettagli tiro chiusi');
    setTimeout(() => announceA11y(msg), 0);
  }, [fixtureId, shot]);

  const enriched = useMemo(() => {
    return mapShotDetails(shot, theme);
  }, [shot, theme]);

  return { visible, shot, enriched, open, close } as const;
}
