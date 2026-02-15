import { resolveSettlementOutcome, SETTLEMENT_EPSILON } from '../services/queries.settlement';

describe('queries settlement helper', () => {
  test('actual equals line settles as void with settled value', () => {
    const out = resolveSettlementOutcome({
      direction: 'over',
      line: 10.5,
      actual: 10.5,
    });

    expect(out.outcome).toBe('void');
    expect(out.settledValue).toBe(10.5);
  });

  test('actual null settles as void', () => {
    const out = resolveSettlementOutcome({
      direction: 'under',
      line: 4.5,
      actual: null,
    });

    expect(out.outcome).toBe('void');
    expect(out.settledValue).toBeUndefined();
  });

  test('epsilon tolerance treats tiny deltas as push', () => {
    const out = resolveSettlementOutcome({
      direction: 'over',
      line: 7.5,
      actual: 7.5 + SETTLEMENT_EPSILON / 2,
    });

    expect(out.outcome).toBe('void');
  });

  test('over/under win-loss resolve correctly outside epsilon', () => {
    const overWin = resolveSettlementOutcome({
      direction: 'over',
      line: 2.5,
      actual: 3,
    });
    const overLoss = resolveSettlementOutcome({
      direction: 'over',
      line: 2.5,
      actual: 2,
    });
    const underWin = resolveSettlementOutcome({
      direction: 'under',
      line: 5.5,
      actual: 5,
    });
    const underLoss = resolveSettlementOutcome({
      direction: 'under',
      line: 5.5,
      actual: 6,
    });

    expect(overWin.outcome).toBe('win');
    expect(overLoss.outcome).toBe('loss');
    expect(underWin.outcome).toBe('win');
    expect(underLoss.outcome).toBe('loss');
  });
});
