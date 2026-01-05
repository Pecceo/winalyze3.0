// File: src/modules/leagues/quotes/utils/positions.ts
// Descrizione: Classificazione ruolo giocatore in bucket per filtri UI.
// Responsabilità: Mappare il nome ruolo (varianti/localizzazioni) in bucket standard.

import type { PositionBucket } from '../constants/domain';
import { POSITION_CLASSIFIERS } from '../constants/positions';
import type { Player } from '../services/schemas';

export function classifyPosition(
  player: Pick<Player, 'position' | 'position_id'>,
): PositionBucket | null {
  const name = player.position?.name ?? null;
  if (!name) return null;
  for (const m of POSITION_CLASSIFIERS) {
    if (m.patterns.some((re) => re.test(name))) {
      return m.bucket;
    }
  }
  return null;
}

export function matchesBucket(
  player: Pick<Player, 'position' | 'position_id'>,
  bucket: PositionBucket | null,
): boolean {
  if (!bucket) return true; // "Tutti"
  return classifyPosition(player) === bucket;
}
