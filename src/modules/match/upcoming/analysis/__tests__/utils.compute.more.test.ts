import type { MatchData } from '../types';
import { calculateWinStats, getCardBorderColor, getStatValue } from '../utils/compute';

const baseMatch = (overrides: Partial<MatchData> = {}): MatchData => ({
  id: 1,
  date: '2024-01-01T00:00:00Z',
  home_team_id: 10,
  away_team_id: 20,
  home_team: { name: 'Home', logo: '' },
  away_team: { name: 'Away', logo: '' },
  match_statistics: { shots_home: 8, shots_away: 5, yellow_cards_home: 2, yellow_cards_away: 3 },
  ...overrides,
});

const ctxBase = {
  statType: 'Tiri Totali' as const,
  mode: 'U/O Squadra' as const,
  locationFilter: 'Tutte' as const,
  isAwayStats: false,
  homeTeamId: '10',
  awayTeamId: '20',
};

test('getStatValue U/O Squadra con Tutte (effettuati/subiti default) per team di casa', () => {
  const match = baseMatch();
  const valueHome = getStatValue({ match, teamId: '10', ...ctxBase });
  const valueAway = getStatValue({ match, teamId: '20', ...ctxBase });
  expect(valueHome).toBe(8); // effettuati casa
  expect(valueAway).toBe(8); // per "Tutte" con away: default = subiti (stat di casa)
});

test('getStatValue U/O Squadra con Casa/Trasferta e switch isAwayStats=true', () => {
  const match = baseMatch();
  const valueHome = getStatValue({
    match,
    teamId: '10',
    ...ctxBase,
    locationFilter: 'Casa/Trasferta',
    isAwayStats: true,
  });
  const valueAway = getStatValue({
    match,
    teamId: '20',
    ...ctxBase,
    locationFilter: 'Casa/Trasferta',
    isAwayStats: true,
  });
  // con switch: casa=subiti (prende away), trasferta=effettuati (prende away della trasferta)
  expect(valueHome).toBe(5);
  expect(valueAway).toBe(5);
});

test('getStatValue 1X2 formatta "home - away"', () => {
  const match = baseMatch();
  const str = getStatValue({ match, teamId: '10', ...ctxBase, mode: '1X2' });
  expect(str).toBe('8 - 5');
});

test('getCardBorderColor in 1X2: verde se team osservato vince nel dato stat', () => {
  const match = baseMatch();
  const colorHome = getCardBorderColor(match, {
    ...ctxBase,
    teamId: '10',
    mode: '1X2',
    lineValue: undefined,
  });
  const colorAway = getCardBorderColor(match, {
    ...ctxBase,
    teamId: '20',
    mode: '1X2',
    lineValue: undefined,
  });
  expect(colorHome).toBe('#10b981'); // home 8 > 5
  expect(colorAway).toBe('#ef4444'); // away perde
});

test('getCardBorderColor in U/O Squadra: confronta con soglia linea', () => {
  const match = baseMatch();
  const green = getCardBorderColor(match, {
    ...ctxBase,
    teamId: '10',
    mode: 'U/O Squadra',
    lineValue: '7.5',
  });
  const red = getCardBorderColor(match, {
    ...ctxBase,
    teamId: '10',
    mode: 'U/O Squadra',
    lineValue: '20.5',
  });
  expect(green).toBe('#10b981');
  expect(red).toBe('#ef4444');
});

test('calculateWinStats calcola correttamente wins/percentage', () => {
  const matches: MatchData[] = [
    baseMatch({ id: 1, match_statistics: { shots_home: 10, shots_away: 5 } }), // win home
    baseMatch({
      id: 2,
      home_team_id: 30,
      away_team_id: 10,
      match_statistics: { shots_home: 3, shots_away: 5 },
    }), // win away teamId=10
    baseMatch({ id: 3, match_statistics: { shots_home: 2, shots_away: 6 } }), // loss home
  ];
  const res = calculateWinStats(matches, '10', 'Tiri Totali');
  expect(res.total).toBe(3);
  expect(res.wins).toBe(2);
  expect(res.percentage).toBe(67);
});
