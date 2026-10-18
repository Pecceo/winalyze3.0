// File: src/modules/leagues/standings/utils/position.ts
// Descrizione: Helper per leggere la posizione ufficiale delle standings.

import type { Standing } from '../services/schemas';

export function resolveStandingPosition(item: Pick<Standing, 'position'>, fallbackIndex: number) {
  const position = Number(item.position);
  return Number.isInteger(position) && position > 0 ? position : fallbackIndex + 1;
}
