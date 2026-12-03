export type App11Area = 'teams' | 'players';
export type App11MetricId = 'team_goals_for' | 'team_goals_against' | 'player_goals';
export type App11MetricGroup = 'attack' | 'defense';
export type App11MetricStatus = 'uncertified' | 'ready' | 'partial' | 'unavailable';

export type App11MetricAvailability = {
  status: App11MetricStatus;
  reason: string | null;
};

export type App11MetricDefinition = {
  id: App11MetricId;
  area: App11Area;
  group: App11MetricGroup;
  measures: readonly ('total' | 'per_match' | 'per90')[];
  defaultMeasure: 'total' | 'per_match' | 'per90';
  defaultDirection: 'asc' | 'desc';
};

export type App11CatalogMetric = App11MetricDefinition & App11MetricAvailability;

/**
 * Development definitions for the candidate Goals slice. Entries remain
 * uncertified and are excluded from the public catalogue until G1 passes.
 */
export const APP11_METRIC_DEFINITIONS: readonly App11MetricDefinition[] = [
  {
    id: 'team_goals_for',
    area: 'teams',
    group: 'attack',
    measures: ['total', 'per_match'],
    defaultMeasure: 'total',
    defaultDirection: 'desc',
  },
  {
    id: 'team_goals_against',
    area: 'teams',
    group: 'defense',
    measures: ['total', 'per_match'],
    defaultMeasure: 'total',
    defaultDirection: 'asc',
  },
  {
    id: 'player_goals',
    area: 'players',
    group: 'attack',
    measures: ['total', 'per_match', 'per90'],
    defaultMeasure: 'total',
    defaultDirection: 'desc',
  },
];

const UNAVAILABLE_UNTIL_SOURCE_VALIDATION: App11MetricAvailability = {
  status: 'uncertified',
  reason: null,
};

export function getApp11Catalog(area: App11Area): App11CatalogMetric[] {
  return APP11_METRIC_DEFINITIONS.filter((metric) => metric.area === area).map((metric) => ({
    ...metric,
    ...UNAVAILABLE_UNTIL_SOURCE_VALIDATION,
  }));
}

export function applyApp11Availability(
  metrics: readonly App11MetricDefinition[],
  availability: Partial<Record<App11MetricId, App11MetricAvailability>>,
): App11CatalogMetric[] {
  return metrics.map((metric) => ({
    ...metric,
    ...(availability[metric.id] ?? UNAVAILABLE_UNTIL_SOURCE_VALIDATION),
  }));
}

export function filterApp11Catalog(
  metrics: readonly App11CatalogMetric[],
  query: string,
  getSearchText: (metric: App11CatalogMetric) => string = (metric) =>
    `${metric.id} ${metric.reason ?? ''}`,
): App11CatalogMetric[] {
  const normalized = normalizeCatalogSearch(query);
  if (!normalized) return [...metrics];

  return metrics.filter((metric) =>
    normalizeCatalogSearch(getSearchText(metric)).includes(normalized),
  );
}

function normalizeCatalogSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[æ]/g, 'ae')
    .replace(/[œ]/g, 'oe')
    .replace(/[ß]/g, 'ss')
    .replace(/[ø]/g, 'o')
    .replace(/[ł]/g, 'l')
    .replace(/[đ]/g, 'd');
}
