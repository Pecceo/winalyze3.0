// File: src/modules/match/completed/ball-coordinates/types/index.ts
// Descrizione: Tipi condivisi dal modulo ball-coordinates.
// Responsabilità: Esportare alias e contratti per servizi, hook e componenti.
// Utilizzo: Importati in tutto il modulo e dalla route match.

// Import librerie di base
import type { infer as ZInfer } from 'zod';

// Import componenti/moduli interni
import { BallCoordinateShotSchema } from '../services/schemas';

export type TeamFilter = 'home' | 'away';
export type ShotView = 'pitch' | 'goal';

// Tipi derivati da Zod: usare z.infer per garantire coerenza con strict typing
export type BallCoordinateShot = ZInfer<typeof BallCoordinateShotSchema>;

export type BallCoordinatesResult = {
  shots: BallCoordinateShot[];
  tableMissing: boolean;
};

export type MatchBallCoordinatesTabProps = {
  fixtureId: string | number;
  homeTeam: {
    id: string | number;
    name?: string | null;
    logo?: string | null;
  };
  awayTeam: {
    id: string | number;
    name?: string | null;
    logo?: string | null;
  };
};
