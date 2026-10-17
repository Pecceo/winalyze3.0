// File: src/modules/leagues/research/utils/categoryMeta.ts
// Descrizione: Metadati per categoria di ricerca: etichetta dell'evento mancante
//   (es. "gol") e unità del volume medio (es. "tiri in porta").
// Responsabilità: Centralizzare le chiavi i18n usate dalle card dei risultati.

import type { ResearchCategory } from '../types';

export type ResearchCategoryMeta = {
  eventKey: string;
  eventFallback: string;
  volumeKey: string;
  volumeFallback: string;
};

export const CATEGORY_META: Record<ResearchCategory, ResearchCategoryMeta> = {
  inceppato: {
    eventKey: 'event.goal',
    eventFallback: 'gol',
    volumeKey: 'volume.shotsOnTarget',
    volumeFallback: 'tiri in porta',
  },
  graziato: {
    eventKey: 'event.card',
    eventFallback: 'cartellino',
    volumeKey: 'volume.fouls',
    volumeFallback: 'falli',
  },
  spento: {
    eventKey: 'event.shot',
    eventFallback: 'tiro',
    volumeKey: 'volume.shots',
    volumeFallback: 'tiri',
  },
  impreciso: {
    eventKey: 'event.shotOnTarget',
    eventFallback: 'tiro in porta',
    volumeKey: 'volume.shotsOnTarget',
    volumeFallback: 'tiri in porta',
  },
  morbido: {
    eventKey: 'event.tackle',
    eventFallback: 'tackle',
    volumeKey: 'volume.tackles',
    volumeFallback: 'tackle',
  },
};

export function getCategoryMeta(category: ResearchCategory): ResearchCategoryMeta {
  return CATEGORY_META[category];
}
