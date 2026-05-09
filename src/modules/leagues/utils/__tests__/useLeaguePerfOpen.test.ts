import { formatLeaguePerfSummary } from '../useLeaguePerfOpen';

describe('formatLeaguePerfSummary', () => {
  it('formats open summary lines with counts and status', () => {
    const summary = formatLeaguePerfSummary(912.4, 'success', {
      fixturesCount: 10,
      roundsCount: 38,
      viewMode: 'overall',
    });

    expect(summary).toBe(
      'perf:open:summary openMs=912 fixturesCount=10 roundsCount=38 viewMode=overall status=success',
    );
  });

  it('omits empty metrics and quotes string values with spaces', () => {
    const summary = formatLeaguePerfSummary(37.8, 'empty', {
      emptyValue: null,
      label: 'Round 1',
      rowsCount: 0,
    });

    expect(summary).toBe('perf:open:summary openMs=38 label="Round 1" rowsCount=0 status=empty');
  });
});
