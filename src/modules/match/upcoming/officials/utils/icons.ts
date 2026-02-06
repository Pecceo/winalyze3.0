// File: src/modules/match/upcoming/officials/utils/icons.ts
// Descrizione: Mapping type_id -> icona EventIcon per assenti/infortuni/squalifiche.
// Responsabilità: Normalizzare i type_id a icone condivise.
// Utilizzo: UnavailablePlayersCard.
// Mappa type_id (sidelined.type_id) -> id icona compatibile con EventIcon
//  - Infortunio -> 23 (vedi app/components/EventIcon.tsx switch case)
//  - Indisponibilità -> 1609
//  - Squalifica -> 20 (rosso)

export type UnavailabilityKind = 'injury' | 'unavailable' | 'suspended' | 'unknown';

export const INJURY_TYPE_IDS = [
  23, 535, 540, 545, 557, 587, 598, 743, 1916, 1918, 1959, 1994, 2017,
] as const;
export const UNAVAILABLE_TYPE_IDS = [1609, 1613, 1614, 1615, 1616, 1617, 1618, 1619] as const;
export const SUSPENDED_TYPE_IDS = [20, 1608, 1610, 1611, 1612, 21] as const;

const injurySet = new Set<number>(INJURY_TYPE_IDS);
const unavailSet = new Set<number>(UNAVAILABLE_TYPE_IDS);
const suspSet = new Set<number>(SUSPENDED_TYPE_IDS);

export function kindFromTypeId(typeId?: number | null): UnavailabilityKind {
  if (!typeId && typeId !== 0) return 'unknown';
  if (injurySet.has(typeId)) return 'injury';
  if (unavailSet.has(typeId)) return 'unavailable';
  if (suspSet.has(typeId)) return 'suspended';
  return 'unknown';
}

export function getUnavailabilityIcon(typeId?: number | null): number | null {
  const k = kindFromTypeId(typeId);
  switch (k) {
    case 'injury':
      return 23;
    case 'unavailable':
      return 1609;
    case 'suspended':
      return 20;
    default:
      return null;
  }
}
