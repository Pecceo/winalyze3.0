#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

const SUMMARY_MARKERS = ['perf:open:summary', 'perf:tti:summary', 'search:summary'];

const PERF_LOG_FILTER_GROUPS = {
  all: [
    'perf:tti',
    'perf:tti:summary',
    'search:success',
    'search:summary',
    'perf:open',
    'perf:open:summary',
    'Homepage.Home.Perf.TTI',
    'Homepage.Today.Perf.Open',
    'Homepage.Duels.Perf.Open',
    'Homepage.DuelsAdhoc.Perf.Open',
    'Homepage.Price.Perf.Open',
    'Homepage.Account.Perf.Open',
    'leagues.',
    'Leagues.Matchday.Perf.Open',
    'Leagues.Standings.Perf.Open',
    'Leagues.Teams.Perf.Open',
    'Leagues.Statistics.Perf.Open',
    'Leagues.Performance.Perf.Open',
    'Leagues.Referee.Perf.Open',
    'Leagues.Quotes.Perf.Open',
    'Leagues.Predictions.Perf.Open',
    'team.',
    'Team.Overview.Perf.Open',
    'Team.Matches.Perf.Open',
    'Team.Statistics.Perf.Open',
    'Team.Roster.Perf.Open',
    'Team.Formations.Perf.Open',
    'player.',
    'Player.Synopsis.Perf.Open',
    'Player.Statistics.Perf.Open',
    'Player.Form.Perf.Open',
    'match.',
    'Match.Completed.Events.Perf.Open',
    'Match.Completed.Statistics.Perf.Open',
    'Match.Completed.Formations.Perf.Open',
    'Match.Completed.BallCoordinates.Perf.Open',
    'Match.PreMatch.Compare.Perf.Open',
    'Match.PreMatch.Analysis.Perf.Open',
    'Match.PreMatch.Officials.Perf.Open',
    'Match.PreMatch.CombinedFormations.Perf.Open',
  ],
  home: [
    'perf:tti',
    'perf:tti:summary',
    'search:success',
    'search:summary',
    'Homepage.Home.Perf.TTI',
  ],
  today: ['perf:open', 'perf:open:summary', 'Homepage.Today.Perf.Open', 'Homepage.Today.Grouping'],
  duels: [
    'homepage.duels',
    'perf:open',
    'perf:open:summary',
    'Homepage.Duels.Perf.Open',
    'Homepage.DuelsAdhoc.Perf.Open',
  ],
  price: ['homepage.price', 'perf:open', 'perf:open:summary', 'Homepage.Price.Perf.Open'],
  account: ['homepage.account', 'perf:open', 'perf:open:summary', 'Homepage.Account.Perf.Open'],
  leagues: ['leagues.', 'Leagues.'],
  'leagues-matchday': ['leagues.matchday', 'Leagues.Matchday.Perf.Open'],
  'leagues-standings': ['leagues.standings', 'Leagues.Standings.Perf.Open'],
  'leagues-teams': ['leagues.teams', 'Leagues.Teams.Perf.Open'],
  'leagues-statistics': ['leagues.statistics', 'Leagues.Statistics.Perf.Open'],
  'leagues-performance': ['leagues.performance', 'Leagues.Performance.Perf.Open'],
  'leagues-referee': ['leagues.referee', 'Leagues.Referee.Perf.Open'],
  'leagues-quotes': ['leagues.quotes', 'Leagues.Quotes.Perf.Open'],
  'leagues-predictions': ['leagues.predictions', 'Leagues.Predictions.Perf.Open'],
  team: ['team.', 'Team.'],
  'team-overview': ['team.overview', 'Team.Overview.Perf.Open'],
  'team-matches': ['team.matches', 'Team.Matches.Perf.Open'],
  'team-statistics': ['team.statistics', 'Team.Statistics.Perf.Open'],
  'team-roster': ['team.roster', 'Team.Roster.Perf.Open'],
  'team-formations': ['team.formations', 'Team.Formations.Perf.Open'],
  player: ['player.', 'Player.'],
  'player-synopsis': ['player.synopsis', 'Player.Synopsis.Perf.Open'],
  'player-statistics': ['player.statistics', 'Player.Statistics.Perf.Open'],
  'player-form': ['player.form', 'Player.Form.Perf.Open'],
  'team-player': ['team.', 'Team.', 'player.', 'Player.'],
  match: ['match.', 'Match.Completed.', 'Match.PreMatch.'],
  'match-completed': ['match.completed.', 'Match.Completed.'],
  'match-completed-events': ['match.completed.events', 'Match.Completed.Events.Perf.Open'],
  'match-completed-statistics': [
    'match.completed.statistics',
    'Match.Completed.Statistics.Perf.Open',
  ],
  'match-completed-formations': [
    'match.completed.formations',
    'Match.Completed.Formations.Perf.Open',
  ],
  'match-completed-coordinates': [
    'match.completed.coordinates',
    'Match.Completed.BallCoordinates.Perf.Open',
  ],
  'match-upcoming': ['match.upcoming.', 'Match.PreMatch.'],
  'match-upcoming-compare': ['match.upcoming.compare', 'Match.PreMatch.Compare.Perf.Open'],
  'match-upcoming-analysis': ['match.upcoming.analysis', 'Match.PreMatch.Analysis.Perf.Open'],
  'match-upcoming-officials': ['match.upcoming.officials', 'Match.PreMatch.Officials.Perf.Open'],
  'match-upcoming-combined-formations': [
    'match.upcoming.combinedFormations',
    'Match.PreMatch.CombinedFormations.Perf.Open',
  ],
};

const KNOWN_MODULE_HINTS = [
  ['homepage.home', 'homepage.home'],
  ['Homepage.Home.Perf.TTI', 'homepage.home'],
  ['homepage.today', 'homepage.today'],
  ['Homepage.Today.Perf.Open', 'homepage.today'],
  ['homepage.duels.adhoc', 'homepage.duels.adhoc'],
  ['Homepage.DuelsAdhoc.Perf.Open', 'homepage.duels.adhoc'],
  ['homepage.duels', 'homepage.duels'],
  ['Homepage.Duels.Perf.Open', 'homepage.duels'],
  ['homepage.price', 'homepage.price'],
  ['Homepage.Price.Perf.Open', 'homepage.price'],
  ['homepage.account', 'homepage.account'],
  ['Homepage.Account.Perf.Open', 'homepage.account'],
  ['leagues.matchday', 'leagues.matchday'],
  ['Leagues.Matchday.Perf.Open', 'leagues.matchday'],
  ['leagues.standings', 'leagues.standings'],
  ['Leagues.Standings.Perf.Open', 'leagues.standings'],
  ['leagues.teams', 'leagues.teams'],
  ['Leagues.Teams.Perf.Open', 'leagues.teams'],
  ['leagues.statistics', 'leagues.statistics'],
  ['Leagues.Statistics.Perf.Open', 'leagues.statistics'],
  ['leagues.performance', 'leagues.performance'],
  ['Leagues.Performance.Perf.Open', 'leagues.performance'],
  ['leagues.referee', 'leagues.referee'],
  ['Leagues.Referee.Perf.Open', 'leagues.referee'],
  ['leagues.quotes', 'leagues.quotes'],
  ['Leagues.Quotes.Perf.Open', 'leagues.quotes'],
  ['leagues.predictions', 'leagues.predictions'],
  ['Leagues.Predictions.Perf.Open', 'leagues.predictions'],
  ['team.overview', 'team.overview'],
  ['Team.Overview.Perf.Open', 'team.overview'],
  ['team.matches', 'team.matches'],
  ['Team.Matches.Perf.Open', 'team.matches'],
  ['team.statistics', 'team.statistics'],
  ['Team.Statistics.Perf.Open', 'team.statistics'],
  ['team.roster', 'team.roster'],
  ['Team.Roster.Perf.Open', 'team.roster'],
  ['team.formations', 'team.formations'],
  ['Team.Formations.Perf.Open', 'team.formations'],
  ['player.synopsis', 'player.synopsis'],
  ['Player.Synopsis.Perf.Open', 'player.synopsis'],
  ['player.statistics', 'player.statistics'],
  ['Player.Statistics.Perf.Open', 'player.statistics'],
  ['player.form', 'player.form'],
  ['Player.Form.Perf.Open', 'player.form'],
  ['match.completed.events', 'match.completed.events'],
  ['Match.Completed.Events.Perf.Open', 'match.completed.events'],
  ['match.completed.statistics', 'match.completed.statistics'],
  ['Match.Completed.Statistics.Perf.Open', 'match.completed.statistics'],
  ['match.completed.formations', 'match.completed.formations'],
  ['Match.Completed.Formations.Perf.Open', 'match.completed.formations'],
  ['match.completed.coordinates', 'match.completed.coordinates'],
  ['Match.Completed.BallCoordinates.Perf.Open', 'match.completed.coordinates'],
  ['match.upcoming.compare', 'match.upcoming.compare'],
  ['Match.PreMatch.Compare.Perf.Open', 'match.upcoming.compare'],
  ['match.upcoming.analysis', 'match.upcoming.analysis'],
  ['Match.PreMatch.Analysis.Perf.Open', 'match.upcoming.analysis'],
  ['match.upcoming.officials', 'match.upcoming.officials'],
  ['Match.PreMatch.Officials.Perf.Open', 'match.upcoming.officials'],
  ['match.upcoming.combinedFormations', 'match.upcoming.combinedFormations'],
  ['Match.PreMatch.CombinedFormations.Perf.Open', 'match.upcoming.combinedFormations'],
];

const PRIMARY_METRIC_CANDIDATES = ['openMs', 'ttiMs', 'durationMs'];

function stripAnsi(text) {
  return String(text || '').replace(/\u001b\[[0-9;]*m/g, '');
}

function roundNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function parseScalarValue(rawValue) {
  let value = String(rawValue || '').trim();
  value = value.replace(/^[`'"]+/, '').replace(/[`'",;)\]}]+$/, '');
  value = value.replace(/\\"/g, '"').replace(/\\'/g, "'");

  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  return value;
}

function parseKeyValueFields(text) {
  const fields = {};
  const keyValuePattern = /([A-Za-z][A-Za-z0-9_.-]*)=(".*?"|'.*?'|[^\s,]+)/g;

  for (const match of text.matchAll(keyValuePattern)) {
    fields[match[1]] = parseScalarValue(match[2]);
  }

  return fields;
}

function findSummaryMarker(line) {
  let bestMatch = null;

  for (const marker of SUMMARY_MARKERS) {
    const index = line.indexOf(marker);
    if (index < 0) continue;
    if (!bestMatch || index < bestMatch.index) {
      bestMatch = { marker, index };
    }
  }

  return bestMatch;
}

function eventNameForMarker(marker) {
  if (marker.startsWith('perf:')) return marker.replace(/:summary$/, '');
  if (marker === 'search:summary') return 'search';
  return marker;
}

function inferModule(line, fields, fallbackModule) {
  if (fallbackModule) return fallbackModule;

  if (typeof fields.module === 'string' && fields.module.trim()) return fields.module.trim();
  if (typeof fields.scope === 'string' && fields.scope.trim()) return fields.scope.trim();
  if (typeof fields.flow === 'string' && fields.flow.trim()) return fields.flow.trim();

  for (const [hint, moduleName] of KNOWN_MODULE_HINTS) {
    if (line.includes(hint)) return moduleName;
  }

  return 'unknown';
}

function resolvePrimaryMetric(fields) {
  for (const candidate of PRIMARY_METRIC_CANDIDATES) {
    if (typeof fields[candidate] === 'number' && Number.isFinite(fields[candidate])) {
      return { metricName: candidate, metricValue: fields[candidate] };
    }
  }

  const msMetric = Object.entries(fields).find(
    ([key, value]) => key.endsWith('Ms') && typeof value === 'number' && Number.isFinite(value),
  );
  if (msMetric) return { metricName: msMetric[0], metricValue: msMetric[1] };

  const numericMetric = Object.entries(fields).find(
    ([, value]) => typeof value === 'number' && Number.isFinite(value),
  );
  if (numericMetric) return { metricName: numericMetric[0], metricValue: numericMetric[1] };

  return { metricName: null, metricValue: null };
}

function extractIsoTimestamp(line) {
  const match = line.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/);
  return match ? match[0] : null;
}

function parsePerformanceLogLine(line, options = {}) {
  const rawLine = stripAnsi(line).trim();
  if (!rawLine) return null;

  const markerMatch = findSummaryMarker(rawLine);
  if (!markerMatch) return null;

  const metricText = rawLine.slice(markerMatch.index + markerMatch.marker.length);
  const fields = parseKeyValueFields(metricText);
  const { metricName, metricValue } = resolvePrimaryMetric(fields);

  return {
    rawLine,
    timestamp: extractIsoTimestamp(rawLine),
    marker: markerMatch.marker,
    event: eventNameForMarker(markerMatch.marker),
    module: inferModule(rawLine, fields, options.module),
    runType: options.runType || 'unspecified',
    status:
      typeof fields.status === 'string' && fields.status.trim() ? fields.status : 'unspecified',
    metricName,
    metricValue,
    fields,
  };
}

function parsePerformanceLogText(text, options = {}) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => parsePerformanceLogLine(line, options))
    .filter(Boolean);
}

function calculateStats(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  const count = sorted.length;

  if (!count) {
    return {
      count: 0,
      values: [],
      mean: null,
      median: null,
      min: null,
      max: null,
      range: null,
    };
  }

  const mean = sorted.reduce((sum, value) => sum + value, 0) / count;
  const midpoint = Math.floor(count / 2);
  const median = count % 2 === 0 ? (sorted[midpoint - 1] + sorted[midpoint]) / 2 : sorted[midpoint];
  const min = sorted[0];
  const max = sorted[count - 1];

  return {
    count,
    values,
    mean: roundNumber(mean),
    median: roundNumber(median),
    min,
    max,
    range: min === max ? `${min}` : `${min}-${max}`,
  };
}

function incrementStatus(statusCounts, status) {
  const key = status || 'unspecified';
  statusCounts[key] = (statusCounts[key] || 0) + 1;
}

function summarizePerformanceRecords(records) {
  const groups = new Map();

  for (const record of records) {
    if (typeof record.metricValue !== 'number' || !Number.isFinite(record.metricValue)) continue;

    const key = [record.module, record.runType, record.event, record.metricName || 'unknown'].join(
      '\u0000',
    );

    if (!groups.has(key)) {
      groups.set(key, {
        module: record.module,
        runType: record.runType,
        event: record.event,
        metricName: record.metricName || 'unknown',
        rawValues: [],
        statusCounts: {},
      });
    }

    const group = groups.get(key);
    group.rawValues.push(record.metricValue);
    incrementStatus(group.statusCounts, record.status);
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      stats: calculateStats(group.rawValues),
    }))
    .sort((a, b) =>
      [a.module, a.runType, a.event, a.metricName]
        .join('|')
        .localeCompare([b.module, b.runType, b.event, b.metricName].join('|')),
    );
}

function buildPerformanceReport(records, metadata = {}) {
  return {
    metadata: {
      generatedAt: new Date().toISOString(),
      environment: metadata.environment || 'android emulator',
      mode: metadata.mode || 'dev',
      runType: metadata.runType || 'unspecified',
      scope: metadata.scope || 'all',
      module: metadata.module || null,
      source: metadata.source || null,
      notes: metadata.notes || null,
    },
    totalRecords: records.length,
    records,
    groups: summarizePerformanceRecords(records),
  };
}

function formatStatusCounts(statusCounts) {
  return Object.entries(statusCounts)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([status, count]) => (count === 1 ? status : `${status} (${count})`))
    .join(', ');
}

function markdownCell(value) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function renderMarkdownReport(report) {
  const lines = ['# Android Performance Report', ''];
  const metadataRows = [
    ['Generated', report.metadata.generatedAt],
    ['Environment', report.metadata.environment],
    ['Mode', report.metadata.mode],
    ['Run type', report.metadata.runType],
    ['Scope', report.metadata.scope],
    ['Module override', report.metadata.module],
    ['Source', report.metadata.source],
    ['Notes', report.metadata.notes],
    ['Parsed records', report.totalRecords],
  ];

  for (const [label, value] of metadataRows) {
    if (value === null || value === undefined || value === '') continue;
    lines.push(`- ${label}: ${value}`);
  }

  lines.push('');

  if (!report.groups.length) {
    lines.push('No parseable performance summary lines found.');
    lines.push('');
    return lines.join('\n');
  }

  lines.push(
    '| Module | Event | Metric | Run type | Runs | Values | Mean | Median | Range | Status |',
  );
  lines.push('| --- | --- | --- | --- | ---: | --- | ---: | ---: | --- | --- |');

  for (const group of report.groups) {
    lines.push(
      `| ${[
        markdownCell(group.module),
        markdownCell(group.event),
        markdownCell(group.metricName),
        markdownCell(group.runType),
        markdownCell(group.stats.count),
        markdownCell(group.rawValues.join(', ')),
        markdownCell(group.stats.mean),
        markdownCell(group.stats.median),
        markdownCell(group.stats.range),
        markdownCell(formatStatusCounts(group.statusCounts)),
      ].join(' | ')} |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}

module.exports = {
  PERF_LOG_FILTER_GROUPS,
  SUMMARY_MARKERS,
  buildPerformanceReport,
  parsePerformanceLogLine,
  parsePerformanceLogText,
  renderMarkdownReport,
  summarizePerformanceRecords,
};
