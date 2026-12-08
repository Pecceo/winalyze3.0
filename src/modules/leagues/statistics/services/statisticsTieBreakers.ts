import type { StatisticsMetric, StatisticsMeasure } from './statisticsCatalog';
import type { StatisticsFact, StatisticsRow } from './statisticsDataset';

type RuleKind =
  | 'continuity'
  | 'variance'
  | 'accuracy'
  | 'median'
  | 'worst'
  | 'cleanSheets'
  | 'redRate'
  | 'yellowRate'
  | 'sample'
  | 'ratingCount'
  | 'attempts'
  | 'minutes'
  | 'minuteMedian';
type Rule = {
  kind: RuleKind;
  order: 'asc' | 'desc';
  numerator?: string;
  denominator?: string;
};
const continuity: Rule = { kind: 'continuity', order: 'desc' };
const regularity: Rule = { kind: 'variance', order: 'asc' };
const sample: Rule = { kind: 'sample', order: 'desc' };
const worst: Rule = { kind: 'worst', order: 'asc' };
const medianLow: Rule = { kind: 'median', order: 'asc' };
const redRate: Rule = { kind: 'redRate', order: 'asc' };
const yellowRate: Rule = { kind: 'yellowRate', order: 'asc' };
const accuracy = (numerator: string, denominator: string): Rule => ({
  kind: 'accuracy',
  order: 'desc',
  numerator,
  denominator,
});

// Every visible category has two explicit, ordered criteria. A criterion that
// cannot be proven for every member of a tie group is skipped for that group.
export const STATISTICS_TIE_RULES: Readonly<Record<string, readonly [Rule, Rule]>> = {
  team_goals_for: [continuity, regularity],
  team_shots: [accuracy('shots_on_target', 'shots'), regularity],
  team_shots_on_target: [accuracy('shots_on_target', 'shots'), regularity],
  team_crosses: [{ kind: 'median', order: 'desc' }, regularity],
  team_corners: [continuity, regularity],
  team_goals_against: [worst, { kind: 'cleanSheets', order: 'desc' }],
  team_shots_against: [worst, medianLow],
  team_sot_against: [worst, medianLow],
  team_corners_against: [worst, medianLow],
  team_tackles: [continuity, regularity],
  team_saves: [continuity, regularity],
  team_interceptions: [continuity, regularity],
  team_fouls: [redRate, yellowRate],
  team_fouls_drawn: [sample, regularity],
  team_yellows: [redRate, worst],
  team_reds: [yellowRate, worst],
  team_possession: [sample, regularity],
  team_passes: [accuracy('accurate_passes', 'passes'), regularity],
  team_accurate_passes: [accuracy('accurate_passes', 'passes'), regularity],
  player_goals: [continuity, regularity],
  player_assists: [continuity, regularity],
  player_ga: [continuity, regularity],
  player_shots: [accuracy('total_shots_on_target', 'total_shots_total'), regularity],
  player_sot: [accuracy('total_shots_on_target', 'total_shots_total'), regularity],
  player_key_passes: [continuity, regularity],
  player_dribbles: [continuity, regularity],
  player_tackles: [continuity, regularity],
  player_interceptions: [continuity, regularity],
  player_clearances: [continuity, regularity],
  player_saves: [continuity, { kind: 'minutes', order: 'desc' }],
  player_duels: [accuracy('total_duels_won', 'total_total_duels'), regularity],
  player_duels_won: [accuracy('total_duels_won', 'total_total_duels'), regularity],
  player_duels_pct: [{ kind: 'attempts', order: 'desc' }, regularity],
  player_aerials: [accuracy('total_aerials_won', 'total_aerials'), regularity],
  player_aerials_won: [accuracy('total_aerials_won', 'total_aerials'), regularity],
  player_aerials_pct: [{ kind: 'attempts', order: 'desc' }, regularity],
  player_fouls: [redRate, yellowRate],
  player_fouls_drawn: [sample, regularity],
  player_yellows: [redRate, sample],
  player_reds: [yellowRate, sample],
  player_rating: [{ kind: 'ratingCount', order: 'desc' }, regularity],
  player_minutes: [sample, regularity],
  player_passes: [accuracy('total_accurate_passes', 'total_passes'), regularity],
  player_accurate_passes: [accuracy('total_accurate_passes', 'total_passes'), regularity],
  player_passes_pct: [{ kind: 'attempts', order: 'desc' }, regularity],
};

function safeNumber(value: number | null | undefined): number | null {
  return value !== null && value !== undefined && Number.isFinite(value) ? value : null;
}
function sumField(facts: readonly StatisticsFact[], field: string): number | null {
  if (!facts.length) return null;
  let sum = 0;
  for (const fact of facts) {
    const value = safeNumber(fact.values[field]);
    if (value === null) return null;
    sum += value;
  }
  return sum;
}
function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
}
function comparePrimary(a: StatisticsRow, b: StatisticsRow): number {
  const left = a.total * b.denominator;
  const right = b.total * a.denominator;
  if (Number.isSafeInteger(left) && Number.isSafeInteger(right)) return Math.sign(left - right);
  return a.value === b.value ? 0 : Math.sign(a.value - b.value);
}
function completeMatches(
  row: StatisticsRow,
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
  matches: readonly StatisticsFact[] | undefined,
): StatisticsFact[] | null {
  if (!matches || matches.length !== row.expectedObservations) return null;
  if (new Set(matches.map((fact) => fact.fixtureId)).size !== matches.length) return null;
  if (metric.area === 'players') {
    const minutes = matches.reduce((sum, fact) => sum + (fact.minutes ?? 0), 0);
    if (
      row.minutes === null ||
      matches.some((fact) => fact.minutes === null) ||
      !close(minutes, row.minutes)
    )
      return null;
  }
  const valid = matches.filter(
    (fact) =>
      safeNumber(fact.values[metric.field]) !== null &&
      (!metric.denominator || safeNumber(fact.values[metric.denominator]) !== null) &&
      (measure !== 'per90' || (fact.minutes !== null && fact.minutes > 0)),
  );
  if (valid.length !== row.observations) return null;
  if (metric.kind !== 'rating' && row.observations !== row.expectedObservations) return null;
  const total = sumField(valid, metric.field);
  if (total === null || !close(total, row.total)) return null;
  if (metric.denominator) {
    const denominator = sumField(valid, metric.denominator);
    if (denominator === null || !close(denominator, row.denominator)) return null;
  } else if (measure === 'per90') {
    const minutes = valid.reduce((sum, fact) => sum + (fact.minutes ?? 0), 0);
    if (!close(minutes, row.denominator)) return null;
  }
  return valid;
}
type Context = {
  metric: StatisticsMetric;
  measure: StatisticsMeasure;
  matchesById: ReadonlyMap<string, readonly StatisticsFact[]>;
  matches: WeakMap<StatisticsRow, StatisticsFact[] | null>;
};
function matchesFor(row: StatisticsRow, context: Context): StatisticsFact[] | null {
  if (context.matches.has(row)) return context.matches.get(row) ?? null;
  const source =
    context.metric.area === 'teams'
      ? row.facts
      : context.matchesById
          .get(row.id)
          ?.filter((fact) => row.facts.some((aggregate) => aggregate.clubId === fact.clubId));
  const matches = source?.every((fact) => Boolean(fact.fixtureId))
    ? completeMatches(row, context.metric, context.measure, source)
    : null;
  context.matches.set(row, matches);
  return matches;
}
function ruleValue(row: StatisticsRow, rule: Rule, context: Context): number | null {
  const { metric, measure } = context;
  if (rule.kind === 'accuracy') {
    const numerator = sumField(row.facts, rule.numerator!);
    const denominator = sumField(row.facts, rule.denominator!);
    return numerator !== null && denominator !== null && denominator > 0
      ? numerator / denominator
      : null;
  }
  if (rule.kind === 'redRate' || rule.kind === 'yellowRate') {
    const field = `${metric.area === 'players' ? 'total_' : ''}${rule.kind === 'redRate' ? 'red_cards' : 'yellow_cards'}`;
    const count = sumField(row.facts, field);
    const exposure = metric.area === 'players' ? row.minutes : row.appearances;
    return count !== null && exposure !== null && exposure > 0 ? count / exposure : null;
  }
  if (rule.kind === 'ratingCount') return row.denominator;
  if (rule.kind === 'attempts') return row.denominator;
  if (rule.kind === 'minutes') return row.minutes;
  if (rule.kind === 'sample')
    return metric.id === 'player_minutes' && measure === 'total'
      ? ruleValue(row, { kind: 'minuteMedian', order: 'desc' }, context)
      : metric.area === 'players' && measure === 'per90'
        ? row.minutes
        : row.observations;
  const matches = matchesFor(row, context);
  if (!matches?.length) return null;
  const values = matches.map((fact) => fact.values[metric.field] as number);
  if (rule.kind === 'continuity') {
    if (measure === 'per90') {
      const minutes = matches.reduce((sum, fact) => sum + (fact.minutes ?? 0), 0);
      return minutes > 0
        ? matches.reduce(
            (sum, fact) => sum + (fact.values[metric.field]! > 0 ? (fact.minutes ?? 0) : 0),
            0,
          ) / minutes
        : null;
    }
    return values.filter((value) => value > 0).length / matches.length;
  }
  if (rule.kind === 'median') return median(values);
  if (rule.kind === 'minuteMedian')
    return matches.every((fact) => fact.minutes !== null)
      ? median(matches.map((fact) => fact.minutes!))
      : null;
  if (rule.kind === 'worst') return Math.max(...values);
  if (rule.kind === 'cleanSheets')
    return values.filter((value) => value === 0).length / values.length;
  if (matches.length < 2) return null;
  const weights = matches.map((fact) =>
    metric.denominator
      ? (fact.values[metric.denominator] ?? 0)
      : measure === 'per90'
        ? (fact.minutes ?? 0)
        : 1,
  );
  const rates = matches.map((fact, index) => {
    const denominator = weights[index]!;
    return metric.denominator
      ? denominator > 0
        ? (fact.values[metric.field] ?? 0) / denominator
        : null
      : measure === 'per90'
        ? denominator > 0
          ? (90 * (fact.values[metric.field] ?? 0)) / denominator
          : null
        : fact.values[metric.field];
  });
  const weighted = rates.flatMap((rate, index) =>
    rate !== null && rate !== undefined && weights[index]! > 0
      ? [{ rate, weight: weights[index]! }]
      : [],
  );
  if (weighted.length < 2) return null;
  const weight = weighted.reduce((sum, item) => sum + item.weight, 0);
  const mean = weighted.reduce((sum, item) => sum + item.rate * item.weight, 0) / weight;
  return weighted.reduce((sum, item) => sum + Math.abs(item.rate - mean) * item.weight, 0) / weight;
}

export function rankWithTieBreakers(
  rows: StatisticsRow[],
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
  direction: 'asc' | 'desc',
  matchFacts: readonly StatisticsFact[] = [],
): StatisticsRow[] {
  const matchesById = new Map<string, StatisticsFact[]>();
  matchFacts.forEach((fact) => {
    const list = matchesById.get(fact.id) ?? [];
    list.push(fact);
    matchesById.set(fact.id, list);
  });
  const context: Context = { metric, measure, matchesById, matches: new WeakMap() };
  const eligible = rows.filter(
    (row) =>
      !row.sampleRequirement || row.sampleRequirement.observed >= row.sampleRequirement.required,
  );
  const ineligible = rows.filter(
    (row) =>
      row.sampleRequirement && row.sampleRequirement.observed < row.sampleRequirement.required,
  );
  eligible.sort(
    (a, b) =>
      (direction === 'desc' ? -comparePrimary(a, b) : comparePrimary(a, b)) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );
  const rules = STATISTICS_TIE_RULES[metric.id];
  const rankGroup = (group: StatisticsRow[], ruleIndex: number, start: number): StatisticsRow[] => {
    if (group.length <= 1 || !rules || ruleIndex >= rules.length) {
      group.forEach((row) => {
        row.rank = start;
      });
      return group;
    }
    const rule = rules[ruleIndex]!;
    if (rule.kind === 'worst' && new Set(group.map((row) => row.observations)).size > 1)
      return rankGroup(group, ruleIndex + 1, start);
    const values = group.map((row) => ruleValue(row, rule, context));
    if (values.some((value) => value === null || !Number.isFinite(value)))
      return rankGroup(group, ruleIndex + 1, start);
    const withValues = group.map((row, index) => ({ row, value: values[index]! }));
    withValues.sort(
      (a, b) =>
        (rule.order === 'desc' ? b.value - a.value : a.value - b.value) ||
        a.row.name.localeCompare(b.row.name) ||
        a.row.id.localeCompare(b.row.id),
    );
    const result: StatisticsRow[] = [];
    for (let index = 0; index < withValues.length; ) {
      let end = index + 1;
      while (end < withValues.length && close(withValues[index]!.value, withValues[end]!.value))
        end++;
      result.push(
        ...rankGroup(
          withValues.slice(index, end).map((item) => item.row),
          ruleIndex + 1,
          start + index,
        ),
      );
      index = end;
    }
    return result;
  };
  const ranked: StatisticsRow[] = [];
  for (let index = 0; index < eligible.length; ) {
    let end = index + 1;
    while (end < eligible.length && comparePrimary(eligible[index]!, eligible[end]!) === 0) end++;
    ranked.push(...rankGroup(eligible.slice(index, end), 0, index + 1));
    index = end;
  }
  ineligible.sort(
    (a, b) =>
      (direction === 'desc' ? -comparePrimary(a, b) : comparePrimary(a, b)) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );
  ineligible.forEach((row) => {
    row.rank = 0;
  });
  return [...ranked, ...ineligible];
}
