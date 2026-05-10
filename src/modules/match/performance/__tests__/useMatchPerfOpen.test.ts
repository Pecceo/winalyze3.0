import { formatMatchPerfSummary } from '../useMatchPerfOpen';

describe('formatMatchPerfSummary', () => {
  it('formats match open summary lines with counts and status', () => {
    const summary = formatMatchPerfSummary(1007.6, 'success', {
      eventsCount: 24,
      sectionsCount: 2,
      surface: 'completed events',
    });

    expect(summary).toBe(
      'perf:open:summary openMs=1008 eventsCount=24 sectionsCount=2 surface="completed events" status=success',
    );
  });

  it('omits empty metrics', () => {
    const summary = formatMatchPerfSummary(4.4, 'disabled', {
      optional: null,
      statisticsRowsCount: 0,
    });

    expect(summary).toBe('perf:open:summary openMs=4 statisticsRowsCount=0 status=disabled');
  });
});
