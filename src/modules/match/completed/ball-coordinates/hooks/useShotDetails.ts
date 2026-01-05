// File: src/modules/match/completed/ball-coordinates/hooks/useShotDetails.ts
// Scopo: gestire stato apertura/chiusura modal e dati arricchiti per un tiro selezionato.

import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { mapShotDetails } from '../utils/shots';

export function useShotDetails(fixtureId: string | number) {
  // Annunciatore a11y runtime-safe per evitare dipendenze di typing su RN in test/typecheck
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  type RNLike = { AccessibilityInfo?: { announceForAccessibility?: (msg: string) => void } };
  const RN: RNLike = (() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('react-native') as RNLike;
    } catch {
      return {};
    }
  })();
  const announceA11y = (msg: string) => RN?.AccessibilityInfo?.announceForAccessibility?.(msg);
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
      const details = mapShotDetails(s);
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
    return mapShotDetails(shot);
  }, [shot]);

  return { visible, shot, enriched, open, close } as const;
}
