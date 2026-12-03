import {
  APP11_METRIC_DEFINITIONS,
  applyApp11Availability,
  filterApp11Catalog,
  getApp11Catalog,
} from '../services/app11Catalog';

describe('APP-11 metric catalogue contract', () => {
  it('keeps only the approved goals slice and defaults it to unavailable', () => {
    expect(APP11_METRIC_DEFINITIONS.map(({ id }) => id)).toEqual([
      'team_goals_for',
      'team_goals_against',
      'player_goals',
    ]);
    expect(getApp11Catalog('teams').map(({ status }) => status)).toEqual([
      'uncertified',
      'uncertified',
    ]);
    expect(getApp11Catalog('players').map(({ status }) => status)).toEqual(['uncertified']);
  });

  it('applies per-metric availability without promoting unvalidated metrics', () => {
    const metrics = applyApp11Availability(APP11_METRIC_DEFINITIONS, {
      team_goals_for: { status: 'ready', reason: null },
      player_goals: { status: 'partial', reason: 'Campione parziale' },
    });

    expect(metrics.map(({ id, status }) => [id, status])).toEqual([
      ['team_goals_for', 'ready'],
      ['team_goals_against', 'uncertified'],
      ['player_goals', 'partial'],
    ]);
    expect(metrics[1]?.reason).toBeNull();
  });

  it('searches localized labels and descriptions without accent sensitivity', () => {
    const metrics = getApp11Catalog('teams');
    const localized = (metric: (typeof metrics)[number]) =>
      metric.id === 'team_goals_for'
        ? 'Gol fatti. Statistiche d’attacco.'
        : 'Gol subiti. Statistiche di difesa.';

    expect(filterApp11Catalog(metrics, 'difesa', localized).map(({ id }) => id)).toEqual([
      'team_goals_against',
    ]);
    expect(filterApp11Catalog(metrics, 'gol fatti', localized).map(({ id }) => id)).toEqual([
      'team_goals_for',
    ]);
    expect(filterApp11Catalog(metrics, 'gól fàtti', localized).map(({ id }) => id)).toEqual([
      'team_goals_for',
    ]);
  });
});
