import { formatPlayerPerfSummary } from '../usePlayerPerfOpen';

describe('formatPlayerPerfSummary', () => {
  it('formats player open summary lines with row counts and status', () => {
    const summary = formatPlayerPerfSummary(508.4, 'success', {
      formRowsCount: 12,
      position: 'Central Midfielder',
      statisticsRowsCount: 1,
    });

    expect(summary).toBe(
      'perf:open:summary openMs=508 formRowsCount=12 position="Central Midfielder" statisticsRowsCount=1 status=success',
    );
  });

  it('keeps disabled status measurable', () => {
    const summary = formatPlayerPerfSummary(4.6, 'disabled', {
      formRowsCount: 0,
      optional: undefined,
    });

    expect(summary).toBe('perf:open:summary openMs=5 formRowsCount=0 status=disabled');
  });
});
