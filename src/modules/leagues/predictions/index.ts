// File: src/modules/leagues/predictions/index.ts
// Description: Public barrel for leagues/predictions module.

export { PredictionsScreen } from './screens/PredictionsScreen';
export type { PredictionsScreenProps } from './screens/PredictionsScreen';
export { useLeaguePredictions, useFixturePredictions } from './hooks';
export type { PredictionCard, PredictionFixture } from './types';
