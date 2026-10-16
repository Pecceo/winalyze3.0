import type { MatchData } from '../types';
import { calculateWinStats, getCardTone, getStatValue } from '../utils/compute';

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

test('orienta gli effettuati della squadra home futura sul suo lato storico reale', () => {
  const historicalAwayMatch = baseMatch({
    home_team_id: 30,
    away_team_id: 10,
    match_statistics: { shots_home: 12, shots_away: 7 },
  });

  const attempted = getStatValue({
    match: historicalAwayMatch,
    teamId: '10',
    ...ctxBase,
  });
  const conceded = getStatValue({
    match: historicalAwayMatch,
    teamId: '10',
    ...ctxBase,
    isAwayStats: true,
  });

  expect(attempted).toBe(7);
  expect(conceded).toBe(12);
});

test('orienta subiti ed effettuati della squadra away futura sul suo lato storico reale', () => {
  const historicalHomeMatch = baseMatch({
    home_team_id: 20,
    away_team_id: 40,
    match_statistics: { shots_home: 9, shots_away: 3 },
  });

  const conceded = getStatValue({
    match: historicalHomeMatch,
    teamId: '20',
    ...ctxBase,
  });
  const attempted = getStatValue({
    match: historicalHomeMatch,
    teamId: '20',
    ...ctxBase,
    isAwayStats: true,
  });

  expect(conceded).toBe(3);
  expect(attempted).toBe(9);
});

test('getStatValue 1X2 formatta "home - away"', () => {
  const match = baseMatch();
  const str = getStatValue({ match, teamId: '10', ...ctxBase, mode: '1X2' });
  expect(str).toBe('8 - 5');
});

test('getCardTone in 1X2: success se team osservato vince nel dato stat', () => {
  const match = baseMatch();
  const toneHome = getCardTone(match, {
    ...ctxBase,
    teamId: '10',
    mode: '1X2',
    lineValue: undefined,
  });
  const toneAway = getCardTone(match, {
    ...ctxBase,
    teamId: '20',
    mode: '1X2',
    lineValue: undefined,
  });
  expect(toneHome).toBe('success'); // home 8 > 5
  expect(toneAway).toBe('danger'); // away perde
});

test('getCardTone in U/O Squadra: confronta con soglia linea', () => {
  const match = baseMatch();
  const green = getCardTone(match, {
    ...ctxBase,
    teamId: '10',
    mode: 'U/O Squadra',
    lineValue: '7.5',
  });
  const red = getCardTone(match, {
    ...ctxBase,
    teamId: '10',
    mode: 'U/O Squadra',
    lineValue: '20.5',
  });
  expect(green).toBe('success');
  expect(red).toBe('danger');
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
