// File: src/modules/leagues/performance/__tests__/metrics.test.ts
// Descrizione: Test di unità per il modello metriche (definizioni + calcolo fatti/subiti/totale).

// Isola dalla i18n reale: lp ritorna il fallback.
jest.mock('../i18n/register', () => ({
  lp: (_key: string, fallback?: string) => fallback ?? _key,
}));

import type { TeamStats } from '../services/schemas';
import { getMetricValues, getMetrics } from '../utils/metrics';

const row = {
  team_id: 't1',
  league_id: 'l1',
  avg_possession: 55,
  avg_corners_for: 4,
  avg_corners_against: 3,
  team: { id: 't1', name: 'Team 1', logo: null },
} as unknown as TeamStats;

describe('performance metrics', () => {
  it('espone 15 metriche con chiavi uniche', () => {
    const metrics = getMetrics();
    expect(metrics).toHaveLength(15);
    const keys = metrics.map((m) => m.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('possesso non ha metrica "subiti" ed è formattato in percentuale', () => {
    const metrics = getMetrics();
    const possession = metrics.find((m) => m.key === 'possession');
    const corners = metrics.find((m) => m.key === 'corners');
    expect(possession?.againstKey).toBeNull();
    expect(corners?.againstKey).not.toBeNull();
    expect(possession?.format(55)).toBe('55%');
    expect(corners?.format(4)).toBe('4');
  });

  it('getMetricValues calcola fatti/subiti/totale', () => {
    const metrics = getMetrics();
    const corners = metrics.find((m) => m.key === 'corners')!;
    const possession = metrics.find((m) => m.key === 'possession')!;

    const cornerValues = getMetricValues(row, corners);
    expect(cornerValues).toEqual({ forValue: 4, againstValue: 3, total: 7 });

    const possessionValues = getMetricValues(row, possession);
    expect(possessionValues).toEqual({ forValue: 55, againstValue: null, total: 55 });
  });

  it('getMetricValues gestisce valori mancanti come 0', () => {
    const empty = { team_id: 'tx', league_id: 'l1', team: null } as unknown as TeamStats;
    const corners = getMetrics().find((m) => m.key === 'corners')!;
    expect(getMetricValues(empty, corners)).toEqual({
      forValue: 0,
      againstValue: 0,
      total: 0,
    });
  });
});
