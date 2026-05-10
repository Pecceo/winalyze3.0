/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildPerformanceReport,
  PERF_LOG_FILTER_GROUPS,
  parsePerformanceLogLine,
  parsePerformanceLogText,
  renderMarkdownReport,
} = require('./android-perf-log-parser.cjs');

test('parses perf:open summary lines with module inference and status', () => {
  const line =
    "05-05 12:00:00.000  1234  5678 I ReactNativeJS: '[I]', '2026-05-05T10:00:00.000Z', 'homepage.today', 'perf:open:summary openMs=1895 matchesCount=72 leaguesCount=20 status=success'";

  const record = parsePerformanceLogLine(line, { runType: 'cold' });

  assert.equal(record.marker, 'perf:open:summary');
  assert.equal(record.event, 'perf:open');
  assert.equal(record.module, 'homepage.today');
  assert.equal(record.runType, 'cold');
  assert.equal(record.status, 'success');
  assert.equal(record.metricName, 'openMs');
  assert.equal(record.metricValue, 1895);
  assert.deepEqual(record.fields, {
    openMs: 1895,
    matchesCount: 72,
    leaguesCount: 20,
    status: 'success',
  });
});

test('parses perf:tti and search summary lines from collected text', () => {
  const text = [
    'noise line',
    "[I] 2026-05-05T10:00:00.000Z homepage.home perf:tti:summary ttiMs=742 leaguesCount=20'",
    '[I] 2026-05-05T10:00:02.000Z homepage.home search:summary durationMs=536 queryLength=4 resultsCount=8 status=success',
  ].join('\n');

  const records = parsePerformanceLogText(text, { runType: 'warm' });

  assert.equal(records.length, 2);
  assert.equal(records[0].event, 'perf:tti');
  assert.equal(records[0].metricName, 'ttiMs');
  assert.equal(records[0].metricValue, 742);
  assert.equal(records[0].status, 'unspecified');
  assert.equal(records[1].event, 'search');
  assert.equal(records[1].metricName, 'durationMs');
  assert.equal(records[1].status, 'success');
});

test('builds grouped statistics for performance reports', () => {
  const records = parsePerformanceLogText(
    [
      'homepage.duels perf:open:summary openMs=625 leaguesCount=22 status=success',
      'homepage.duels perf:open:summary openMs=323 leaguesCount=22 status=success',
      'homepage.duels perf:open:summary openMs=366 leaguesCount=22 status=success',
    ].join('\n'),
    { runType: 'cold' },
  );

  const report = buildPerformanceReport(records, {
    environment: 'android emulator',
    mode: 'dev',
    runType: 'cold',
    scope: 'duels',
  });

  assert.equal(report.totalRecords, 3);
  assert.equal(report.groups.length, 1);
  assert.equal(report.groups[0].stats.count, 3);
  assert.equal(report.groups[0].stats.mean, 438);
  assert.equal(report.groups[0].stats.median, 366);
  assert.equal(report.groups[0].stats.range, '323-625');
  assert.deepEqual(report.groups[0].statusCounts, { success: 3 });
});

test('renders markdown report table with raw values and status counts', () => {
  const records = parsePerformanceLogText(
    [
      'homepage.price perf:open:summary openMs=81 status=disabled',
      'homepage.price perf:open:summary openMs=43 status=disabled',
    ].join('\n'),
    { runType: 'warm' },
  );

  const markdown = renderMarkdownReport(buildPerformanceReport(records, { runType: 'warm' }));

  assert.match(markdown, /Android Performance Report/);
  assert.match(markdown, /homepage\.price/);
  assert.match(markdown, /81, 43/);
  assert.match(markdown, /disabled \(2\)/);
});

test('infers leagues modules and exposes dedicated logcat scopes', () => {
  const line =
    "05-07 12:00:00.000  1234  5678 I ReactNativeJS: '[I]', '2026-05-07T10:00:00.000Z', 'leagues.matchday', 'perf:open:summary openMs=912 fixturesCount=10 roundsCount=38 status=success'";

  const record = parsePerformanceLogLine(line, { runType: 'warm' });

  assert.equal(record.module, 'leagues.matchday');
  assert.equal(record.metricName, 'openMs');
  assert.equal(record.metricValue, 912);
  assert.equal(record.fields.fixturesCount, 10);
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['leagues-matchday'], [
    'leagues.matchday',
    'Leagues.Matchday.Perf.Open',
  ]);
  assert.ok(PERF_LOG_FILTER_GROUPS.leagues.includes('leagues.'));
});

test('infers team and player modules and exposes dedicated logcat scopes', () => {
  const records = parsePerformanceLogText(
    [
      'team.roster perf:open:summary openMs=640 rosterRowsCount=24 visiblePlayersCount=24 status=success',
      'Player.Form.Perf.Open perf:open:summary openMs=415 formRowsCount=8 status=success',
    ].join('\n'),
    { runType: 'warm' },
  );

  assert.equal(records.length, 2);
  assert.equal(records[0].module, 'team.roster');
  assert.equal(records[0].fields.rosterRowsCount, 24);
  assert.equal(records[1].module, 'player.form');
  assert.equal(records[1].fields.formRowsCount, 8);
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['team-roster'], ['team.roster', 'Team.Roster.Perf.Open']);
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['player-form'], ['player.form', 'Player.Form.Perf.Open']);
  assert.ok(PERF_LOG_FILTER_GROUPS.team.includes('team.'));
  assert.ok(PERF_LOG_FILTER_GROUPS.player.includes('player.'));
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['team-player'], ['team.', 'Team.', 'player.', 'Player.']);
});

test('infers match modules and exposes completed/upcoming logcat scopes', () => {
  const records = parsePerformanceLogText(
    [
      'match.completed.events perf:open:summary openMs=812 eventsCount=22 sectionsCount=2 status=success',
      'Match.PreMatch.Officials.Perf.Open perf:open:summary openMs=430 officialsCount=22 unavailablePlayersCount=3 status=success',
    ].join('\n'),
    { runType: 'warm' },
  );

  assert.equal(records.length, 2);
  assert.equal(records[0].module, 'match.completed.events');
  assert.equal(records[0].fields.eventsCount, 22);
  assert.equal(records[1].module, 'match.upcoming.officials');
  assert.equal(records[1].fields.officialsCount, 22);
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['match-completed-events'], [
    'match.completed.events',
    'Match.Completed.Events.Perf.Open',
  ]);
  assert.deepEqual(PERF_LOG_FILTER_GROUPS['match-upcoming-officials'], [
    'match.upcoming.officials',
    'Match.PreMatch.Officials.Perf.Open',
  ]);
  assert.ok(PERF_LOG_FILTER_GROUPS.match.includes('match.'));
  assert.ok(PERF_LOG_FILTER_GROUPS['match-upcoming'].includes('Match.PreMatch.'));
});
