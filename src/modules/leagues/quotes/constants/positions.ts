// File: src/modules/leagues/quotes/constants/positions.ts
// Descrizione: Pattern regex per classificare ruoli in bucket.
// Responsabilità: Configurazione esterna riusabile.
// Utilizzo: import { POSITION_CLASSIFIERS } from '@/modules/leagues/quotes/constants/positions';

import type { PositionBucket } from './domain';

export const POSITION_CLASSIFIERS: Array<{ bucket: PositionBucket; patterns: RegExp[] }> = [
  { bucket: 'PORTIERI', patterns: [/\bgk\b/i, /portier/i, /goal\s*keeper/i] },
  { bucket: 'DIFENSORI', patterns: [/\bdf\b/i, /difensor/i, /defend/i, /back/i] },
  { bucket: 'CENTROCAMPISTI', patterns: [/\bmf\b/i, /centrocamp/i, /midfield/i] },
  { bucket: 'ATTACCANTI', patterns: [/\bfw\b/i, /attaccant/i, /forward/i, /striker/i] },
];
