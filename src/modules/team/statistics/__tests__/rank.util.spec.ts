// File: src/modules/team/statistics/__tests__/rank.util.spec.ts
// Descrizione: Test della util classifica (getRankInfo: tono + posizione).

import type { LeagueTeamStatsRow } from '@/modules/team/statistics/services/schemas';
import { getRankBarPercent, getRankInfo } from '@/modules/team/statistics/utils/rank';

const make = (key: string, n = 10): LeagueTeamStatsRow[] =>
  Array.from({ length: n }, (_, i) => ({
    team_id: String(i + 1),
    [key]: n - i,
  })) as unknown as LeagueTeamStatsRow[];

describe('getRankInfo', () => {
  it('è neutro senza dati lega', () => {
    expect(getRankInfo({ key: 'avg_shots_for', kind: 'for' })).toEqual({
      tone: 'neutral',
      position: null,
      total: 0,
    });
  });

  it('prima in una stat higher-is-better → positivo e 1ª', () => {
    const r = getRankInfo({
      key: 'avg_shots_for',
      kind: 'for',
      teamId: '1',
      leagueStats: make('avg_shots_for'),
    });
    expect(r.tone).toBe('positive');
    expect(r.position).toBe(1);
    expect(r.total).toBe(10);
  });

  it('ultima in una stat higher-is-better → negativo e ultima', () => {
    const r = getRankInfo({
      key: 'avg_shots_for',
      kind: 'for',
      teamId: '10',
      leagueStats: make('avg_shots_for'),
    });
    expect(r.tone).toBe('negative');
    expect(r.position).toBe(10);
  });

  it('meno falli → positivo e 1ª (stat invertita)', () => {
    const r = getRankInfo({
      key: 'avg_fouls_for',
      kind: 'for',
      teamId: '10',
      leagueStats: make('avg_fouls_for'),
    });
    expect(r.tone).toBe('positive');
    expect(r.position).toBe(1);
  });

  it('calcola la barra come ranking di lega', () => {
    expect(getRankBarPercent({ position: null, total: 10 })).toBeNull();
    expect(getRankBarPercent({ position: 1, total: 20 })).toBe(100);
    expect(getRankBarPercent({ position: 10, total: 20 })).toBe(55);
    expect(getRankBarPercent({ position: 20, total: 20 })).toBe(5);
  });
});
