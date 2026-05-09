import { formatTeamPerfSummary } from '../useTeamPerfOpen';

describe('formatTeamPerfSummary', () => {
  it('formats team open summary lines with counts and status', () => {
    const summary = formatTeamPerfSummary(1241.7, 'success', {
      matchesCount: 38,
      scopeKey: 'single league',
      statisticsRowsCount: 1,
    });

    expect(summary).toBe(
      'perf:open:summary openMs=1242 matchesCount=38 scopeKey="single league" statisticsRowsCount=1 status=success',
    );
  });

  it('omits empty metrics', () => {
    const summary = formatTeamPerfSummary(11.2, 'empty', {
      rosterRowsCount: 0,
      optional: null,
    });

    expect(summary).toBe('perf:open:summary openMs=11 rosterRowsCount=0 status=empty');
  });
});
