import {
  dynamicMinLineMatchTotalOffsides,
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  poissonCdf,
  probOverLinePoisson,
  sortPredictionCards,
} from '../services/engine';

describe('leagues/predictions engine', () => {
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

  test('generates team, player and referee cards', () => {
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
          crosses: 18,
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
        priorPer90: {
          shots: 2.4,
          shots_on_target: 1.1,
          key_passes: 1.9,
          tackles: 0.8,
          fouls: 1.2,
          passes: 43,
          yellow_cards: 0.2,
          saves: 3.1,
          xg: 0.36,
        },
        recentPer90: {
          shots: 2.8,
          shots_on_target: 1.2,
          key_passes: 2.1,
          tackles: 0.7,
          fouls: 1.0,
          passes: 45,
          yellow_cards: 0.15,
          saves: 3.4,
          xg: 0.41,
        },
        isGoalkeeper: true,
        priorPct: { accurate_pass_pct: 84 },
        recentPct: { accurate_pass_pct: 86 },
        refereeFactor: { fouls: 1.05, yellow_cards: 1.02 },
      },
    });

    const all = sortPredictionCards([...teamCards, ...playerCards, ...refCards]);

    expect(teamCards.length).toBeGreaterThanOrEqual(2);
    expect(playerCards.length).toBeGreaterThanOrEqual(2);
    expect(refCards.length).toBeGreaterThanOrEqual(2);
    expect(all.every((card) => card.prob >= 0 && card.prob <= 1)).toBe(true);

    expect(teamCards.some((card) => String(card.marketKey) === 'team_goals')).toBe(false);
    expect(playerCards.some((card) => card.marketKey === 'player_saves')).toBe(true);
    expect(
      playerCards.some((card) => card.marketKey === 'player_saves' && card.direction === 'under'),
    ).toBe(false);

    const hasDuplicateByMarket = (cards: Array<{ marketKey: string }>) =>
      cards.length !== new Set(cards.map((card) => card.marketKey)).size;
    expect(hasDuplicateByMarket(teamCards)).toBe(false);
    expect(hasDuplicateByMarket(playerCards)).toBe(false);
    expect(hasDuplicateByMarket(refCards)).toBe(false);

    expect(refCards.some((card) => card.marketKey === 'match_total_shots')).toBe(true);
    expect(refCards.some((card) => card.marketKey === 'match_total_tackles')).toBe(true);
    expect(
      playerCards.some(
        (card) =>
          (card.marketKey === 'player_shots' ||
            card.marketKey === 'player_shots_on_target' ||
            card.marketKey === 'player_tackles' ||
            card.marketKey === 'player_fouls_committed' ||
            card.marketKey === 'player_yellow_card') &&
          card.direction === 'under',
      ),
    ).toBe(false);

    const teamTitleCard = teamCards.find((card) => card.marketKey === 'team_offsides');
    expect(teamTitleCard?.title.toLowerCase()).toMatch(/(over|under)/);
    expect(teamTitleCard?.title.toLowerCase()).toContain('fuorigioco');
    expect(teamTitleCard?.title.toLowerCase()).not.toContain('squadra');

    const yellowCardTitle = playerCards.find((card) => card.marketKey === 'player_yellow_card');
    if (yellowCardTitle) {
      expect(yellowCardTitle.title.toLowerCase()).toContain('ammonito');
      expect(yellowCardTitle.title.toLowerCase()).not.toContain('over 0.5');
    }

    expect(
      teamCards.some((card) => card.marketKey === 'team_cards_red' && card.direction === 'under'),
    ).toBe(false);
    for (let index = 1; index < all.length; index += 1) {
      expect(all[index - 1]?.prob ?? 0).toBeGreaterThanOrEqual(all[index]?.prob ?? 0);
    }
  });

  test('enforces minimum lines for critical player markets', () => {
    const playerCards = generatePlayerPredictionCards({
      fixtureId: 201,
      player: {
        playerId: 31,
        playerName: 'Goalkeeper Test',
        teamId: 7,
        teamName: 'Team G',
        sampleMatches: 12,
        expectedMinutes: 90,
        priorPer90: {
          shots: 0.4,
          shots_on_target: 0.1,
          tackles: 0.4,
          fouls: 2.7,
          passes: 24,
          yellow_cards: 0.1,
          saves: 3.6,
        },
        recentPer90: {
          shots: 0.5,
          shots_on_target: 0.2,
          tackles: 0.5,
          fouls: 2.5,
          passes: 26,
          yellow_cards: 0.1,
          saves: 3.8,
        },
        isGoalkeeper: true,
        priorPct: { accurate_pass_pct: 72 },
        recentPct: { accurate_pass_pct: 74 },
      },
    });

    const foulsCard = playerCards.find((card) => card.marketKey === 'player_fouls_committed');
    const savesCard = playerCards.find((card) => card.marketKey === 'player_saves');

    expect(foulsCard).toBeDefined();
    expect(savesCard).toBeDefined();
    expect(foulsCard?.line ?? 0).toBeGreaterThanOrEqual(1.5);
    expect(savesCard?.line ?? 0).toBeGreaterThanOrEqual(2.5);
  });

  test('enforces team_offsides minimum line 1.5', () => {
    const cards = generateTeamPredictionCards({
      fixtureId: 301,
      team: {
        teamId: 11,
        teamName: 'Team Off',
        side: 'home',
        sampleMatches: 10,
        prior: {
          offsides: 1.7,
          shots: 10,
          shots_on_target: 4.1,
          corners: 4.8,
          fouls: 11.2,
          yellow_cards: 2,
          red_cards: 0.1,
          possession_pct: 52,
        },
        recent: {
          offsides: 1.9,
          shots: 10.8,
          shots_on_target: 4.2,
          corners: 5,
          fouls: 10.7,
          yellow_cards: 1.8,
          red_cards: 0.1,
          possession_pct: 53,
        },
      },
    });

    const offsidesCard = cards.find((card) => card.marketKey === 'team_offsides');
    expect(offsidesCard).toBeDefined();
    expect(offsidesCard?.line ?? 0).toBeGreaterThanOrEqual(1.5);
    expect(offsidesCard?.line).not.toBe(0.5);
  });

  test('computes dynamic minimum line for match_total_offsides', () => {
    expect(dynamicMinLineMatchTotalOffsides(0.9)).toBe(1.5);
    expect(dynamicMinLineMatchTotalOffsides(3.4)).toBe(2.5);
    expect(dynamicMinLineMatchTotalOffsides(8.2)).toBe(7.5);
  });

  test('skips market when no line is within target tolerance', () => {
    const cards = generatePlayerPredictionCards({
      fixtureId: 401,
      player: {
        playerId: 88,
        playerName: 'Low Saves GK',
        teamId: 18,
        teamName: 'Team L',
        sampleMatches: 9,
        expectedMinutes: 90,
        priorPer90: {
          shots: 1.9,
          shots_on_target: 0.4,
          tackles: 0.6,
          fouls: 0.7,
          passes: 28,
          yellow_cards: 0.1,
          saves: 0.2,
        },
        recentPer90: {
          shots: 1.8,
          shots_on_target: 0.4,
          tackles: 0.6,
          fouls: 0.8,
          passes: 29,
          yellow_cards: 0.1,
          saves: 0.3,
        },
        isGoalkeeper: true,
        priorPct: { accurate_pass_pct: 79 },
        recentPct: { accurate_pass_pct: 80 },
      },
    });

    expect(cards.some((card) => card.marketKey === 'player_saves')).toBe(false);
    expect(cards.some((card) => card.marketKey === 'player_shots')).toBe(true);
  });

  test('emits market-like telemetry for selected and skipped branches', () => {
    const events: Array<{ kind: string; marketKey: string }> = [];

    const selectedCards = generateTeamPredictionCards({
      fixtureId: 501,
      team: {
        teamId: 44,
        teamName: 'Telemetry FC',
        side: 'home',
        sampleMatches: 11,
        prior: {
          shots: 11.4,
          shots_on_target: 4.8,
          corners: 5.2,
          fouls: 11.1,
          offsides: 1.6,
          yellow_cards: 2.3,
          red_cards: 0.2,
          possession_pct: 54,
        },
        recent: {
          shots: 12.1,
          shots_on_target: 4.9,
          corners: 5.4,
          fouls: 11.8,
          offsides: 1.9,
          yellow_cards: 2.1,
          red_cards: 0.1,
          possession_pct: 55,
        },
      },
      onMarketLikeTelemetry: (event) => {
        events.push({ kind: event.kind, marketKey: String(event.marketKey) });
      },
    });
    expect(selectedCards.length).toBeGreaterThan(0);
    expect(events.some((event) => event.kind === 'selected')).toBe(true);

    const skippedEvents: Array<{ kind: string; marketKey: string }> = [];
    generatePlayerPredictionCards({
      fixtureId: 502,
      player: {
        playerId: 77,
        playerName: 'Sparse GK',
        teamId: 9,
        teamName: 'Sparse',
        sampleMatches: 8,
        expectedMinutes: 90,
        priorPer90: {
          shots: 0.2,
          shots_on_target: 0.05,
          tackles: 0.1,
          fouls: 0.2,
          passes: 10,
          yellow_cards: 0.05,
          saves: 0.1,
        },
        recentPer90: {
          shots: 0.1,
          shots_on_target: 0.02,
          tackles: 0.1,
          fouls: 0.1,
          passes: 11,
          yellow_cards: 0.05,
          saves: 0.1,
        },
        isGoalkeeper: true,
        priorPct: { accurate_pass_pct: 70 },
        recentPct: { accurate_pass_pct: 71 },
      },
      onMarketLikeTelemetry: (event) => {
        skippedEvents.push({ kind: event.kind, marketKey: String(event.marketKey) });
      },
    });
    expect(skippedEvents.some((event) => event.kind === 'skipped_tolerance')).toBe(true);
  });
});
