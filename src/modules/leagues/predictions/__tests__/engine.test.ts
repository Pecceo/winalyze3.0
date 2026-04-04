import { setLocale } from '@/core/i18n';

import {
  generateMatchPredictionCards,
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  poissonCdf,
  probOverLinePoisson,
  sortPredictionCards,
} from '../services/engine';

describe('leagues/predictions engine', () => {
  beforeEach(() => {
    setLocale('it');
  });

  test('poisson helpers are bounded and monotonic', () => {
    const cdf0 = poissonCdf(0, 1.2);
    const cdf1 = poissonCdf(1, 1.2);
    const cdf2 = poissonCdf(2, 1.2);

    expect(cdf0).toBeGreaterThanOrEqual(0);
    expect(cdf2).toBeLessThanOrEqual(1);
    expect(cdf1).toBeGreaterThan(cdf0);
    expect(cdf2).toBeGreaterThan(cdf1);

    const over15 = probOverLinePoisson(1.8, 1.5);
    expect(over15).toBeGreaterThan(0);
    expect(over15).toBeLessThan(1);
  });

  test('generates diversified team, player, referee and match cards', () => {
    const teamCards = generateTeamPredictionCards({
      fixtureId: 100,
      team: {
        teamId: 10,
        teamName: 'Team A',
        side: 'home',
        sampleMatches: 8,
        prior: {
          shots: 11,
          shots_on_target: 4.2,
          corners: 5.1,
          fouls: 12,
          offsides: 1.8,
          yellow_cards: 2.1,
          red_cards: 0.2,
          xg: 1.5,
          attacks: 88,
          dangerous_attacks: 34,
          crosses: 19,
          possession_pct: 53,
        },
        recent: {
          shots: 12,
          shots_on_target: 4.8,
          corners: 5.8,
          fouls: 11,
          offsides: 1.5,
          yellow_cards: 2.4,
          red_cards: 0.1,
          xg: 1.7,
          attacks: 92,
          dangerous_attacks: 36,
          crosses: 21,
          possession_pct: 55,
        },
        refereeFactor: {
          fouls: 1.08,
          yellow_cards: 1.05,
          red_cards: 1,
        },
      },
    });

    const refCards = generateRefereePredictionCards({
      fixtureId: 100,
      referee: {
        refereeId: 50,
        refereeName: 'Ref A',
        matchesCount: 22,
        base: {
          fouls_total: 26.2,
          yellow_cards_total: 4.7,
          red_cards_total: 0.28,
        },
        teamAdjusted: {
          fouls_total: 27.1,
          yellow_cards_total: 5.0,
          red_cards_total: 0.31,
        },
      },
    });

    const matchCards = generateMatchPredictionCards({
      fixtureId: 100,
      match: {
        matchId: 100,
        matchLabel: 'Team A vs Team B',
        sampleMatches: 8,
        base: {
          shots_total: 24.5,
          shots_on_target_total: 8.2,
          corners_total: 10.1,
          fouls_total: 25.2,
          offsides_total: 3.6,
          cards_total: 4.5,
          tackles_total: 27.1,
        },
        teamAdjusted: {
          shots_total: 25.8,
          shots_on_target_total: 8.7,
          corners_total: 10.6,
          fouls_total: 26.4,
          offsides_total: 3.9,
          cards_total: 4.9,
          tackles_total: 28.3,
        },
      },
    });

    const playerCards = generatePlayerPredictionCards({
      fixtureId: 100,
      player: {
        playerId: 77,
        playerName: 'Player A',
        teamId: 10,
        teamName: 'Team A',
        sampleMatches: 8,
        expectedMinutes: 79,
        positionGroup: 'att',
        priorPer90: {
          shots: 2.4,
          shots_on_target: 1.1,
          key_passes: 1.9,
          fouls_drawn: 2.2,
          successful_dribbles: 2.8,
          offsides: 1.4,
          xg: 0.36,
          xa: 0.21,
        },
        recentPer90: {
          shots: 2.8,
          shots_on_target: 1.2,
          key_passes: 2.8,
          fouls_drawn: 2.4,
          successful_dribbles: 3.1,
          offsides: 1.6,
          xg: 0.41,
          xa: 0.24,
        },
        priorPct: { accurate_pass_pct: 84 },
        recentPct: { accurate_pass_pct: 86 },
      },
    });

    const all = sortPredictionCards([...teamCards, ...playerCards, ...refCards, ...matchCards]);

    expect(teamCards.length).toBeGreaterThanOrEqual(3);
    expect(playerCards.length).toBeGreaterThanOrEqual(2);
    expect(refCards.length).toBeGreaterThanOrEqual(1);
    expect(matchCards.length).toBeGreaterThanOrEqual(2);
    expect(all.every((card) => card.prob >= 0 && card.prob <= 1)).toBe(true);

    expect(refCards.every((card) => String(card.marketKey).startsWith('ref_match_'))).toBe(true);
    expect(matchCards.some((card) => card.marketKey === 'match_total_shots')).toBe(true);
    expect(matchCards.some((card) => card.scope === 'match')).toBe(true);
    expect(playerCards.some((card) => card.marketKey === 'player_key_passes')).toBe(true);
    expect(playerCards.some((card) => card.marketKey === 'player_saves')).toBe(false);
    expect(
      teamCards.some((card) =>
        ['team_attacks', 'team_dangerous_attacks', 'team_crosses'].includes(String(card.marketKey)),
      ),
    ).toBe(false);
    expect(teamCards[0]?.reasons).toHaveLength(1);
    expect(teamCards[0]?.subtitle).toBe('');
    expect(teamCards[0]?.reasons[0]).toContain('Per questo');
    expect(teamCards[0]?.reasons[0]).toContain('scelta tecnica');
    expect(teamCards[0]?.reasons[0]).not.toContain('Media stagione:');
    expect(teamCards[0]?.reasons[0]).not.toContain('Atteso');
  });

  test('enforces explicit minimum lines for critical player markets', () => {
    const goalkeeperCards = generatePlayerPredictionCards({
      fixtureId: 201,
      player: {
        playerId: 31,
        playerName: 'Goalkeeper Test',
        teamId: 7,
        teamName: 'Team G',
        sampleMatches: 12,
        expectedMinutes: 90,
        positionGroup: 'gk',
        isGoalkeeper: true,
        priorPer90: { fouls: 2.7, saves: 3.6 },
        recentPer90: { fouls: 2.5, saves: 3.8 },
        priorPct: { accurate_pass_pct: 72 },
        recentPct: { accurate_pass_pct: 74 },
      },
    });

    const foulsCard = goalkeeperCards.find((card) => card.marketKey === 'player_fouls_committed');
    const savesCard = goalkeeperCards.find((card) => card.marketKey === 'player_saves');

    expect(foulsCard).toBeUndefined();
    expect(savesCard).toBeDefined();
    expect(savesCard?.line ?? 0).toBeGreaterThanOrEqual(2.5);
  });

  test('filters player markets by role affinity', () => {
    const defenderCards = generatePlayerPredictionCards({
      fixtureId: 301,
      player: {
        playerId: 91,
        playerName: 'Defender Test',
        teamId: 10,
        teamName: 'Team A',
        sampleMatches: 10,
        expectedMinutes: 88,
        positionGroup: 'def',
        priorPer90: {
          tackles: 2.8,
          interceptions: 1.9,
          duels_won: 9.1,
          shots: 0.5,
          xg: 0.04,
        },
        recentPer90: {
          tackles: 3.1,
          interceptions: 2.1,
          duels_won: 9.4,
          shots: 0.4,
          xg: 0.03,
        },
        priorPct: {},
        recentPct: {},
      },
    });

    expect(defenderCards.some((card) => card.marketKey === 'player_interceptions')).toBe(true);
    expect(defenderCards.some((card) => card.marketKey === 'player_duels_won')).toBe(true);
    expect(defenderCards.some((card) => card.marketKey === 'player_shots')).toBe(false);
    expect(defenderCards.some((card) => card.marketKey === 'player_xg')).toBe(false);
  });
});
