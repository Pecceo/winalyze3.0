// File: src/modules/leagues/predictions/services/modelScore.ts
// Description: Aggregate the model's verified track record from settled prediction cards.
// Responsibility: Pure counting of win/loss/void outcomes + hit-rate (decisi = win + loss).

import type { PredictionCard } from './engine';

export type ModelScore = {
  win: number;
  loss: number;
  void: number;
  decided: number; // win + loss (esclude i void)
  settled: number; // win + loss + void (pronostici verificati)
  hitRate: number | null; // win / decided, null se nessun esito deciso
};

export function aggregateModelScore(
  cards: ReadonlyArray<Pick<PredictionCard, 'settledOutcome'>>,
): ModelScore {
  let win = 0;
  let loss = 0;
  let voided = 0;

  for (const card of cards) {
    if (card.settledOutcome === 'win') win += 1;
    else if (card.settledOutcome === 'loss') loss += 1;
    else if (card.settledOutcome === 'void') voided += 1;
  }

  const decided = win + loss;
  return {
    win,
    loss,
    void: voided,
    decided,
    settled: decided + voided,
    hitRate: decided > 0 ? win / decided : null,
  };
}
