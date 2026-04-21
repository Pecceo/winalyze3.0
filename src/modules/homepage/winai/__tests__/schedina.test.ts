import { buildWinAiSchedinaPage, buildWinAiSchedinaTickets } from '../services/schedina';
import type { WinAiValuebetRow } from '../services/schemas';

const NOW = Date.parse('2026-04-20T08:00:00.000Z');
const FUTURE_KICKOFF = '2026-04-21T18:00:00.000Z';

function createValuebet(overrides: Partial<WinAiValuebetRow> = {}): WinAiValuebetRow {
  const id = overrides.id ?? 'valuebet-1';
  const fixtureId = overrides.fixtureId ?? 1001;
  const hasOverride = (key: keyof WinAiValuebetRow) =>
    Object.prototype.hasOwnProperty.call(overrides, key);

  return {
    id,
    fixtureId,
    leagueId: hasOverride('leagueId') ? (overrides.leagueId ?? null) : 10,
    marketId: hasOverride('marketId') ? (overrides.marketId ?? null) : 20,
    oddId: overrides.oddId ?? 30,
    marketKey: hasOverride('marketKey') ? (overrides.marketKey ?? null) : 'match_winner',
    selectionKey: overrides.selectionKey ?? 'home',
    total: hasOverride('total') ? (overrides.total ?? null) : null,
    odd: overrides.odd ?? 1.7,
    outcome: overrides.outcome ?? 'pending',
    createdAt: overrides.createdAt ?? '2026-04-20T07:00:00.000Z',
    kickoffAt: overrides.kickoffAt ?? FUTURE_KICKOFF,
    fixtureLabel: overrides.fixtureLabel ?? `Fixture ${fixtureId}`,
    homeTeam: overrides.homeTeam ?? `Home ${fixtureId}`,
    awayTeam: overrides.awayTeam ?? `Away ${fixtureId}`,
    homeTeamLogo: overrides.homeTeamLogo ?? null,
    awayTeamLogo: overrides.awayTeamLogo ?? null,
    leagueName: overrides.leagueName ?? `League ${overrides.leagueId ?? 10}`,
    leagueLogo: overrides.leagueLogo ?? null,
    leagueCountryFlag: overrides.leagueCountryFlag ?? null,
    marketLabel: hasOverride('marketLabel') ? (overrides.marketLabel ?? null) : 'Match winner',
    calibrationRunId: hasOverride('calibrationRunId') ? (overrides.calibrationRunId ?? null) : 2,
    modelProbability: overrides.modelProbability ?? 0.66,
    expectedValue: overrides.expectedValue ?? null,
    edge: overrides.edge ?? null,
    confidenceScore: overrides.confidenceScore ?? 0.82,
  };
}

function createPool(count: number): WinAiValuebetRow[] {
  return Array.from({ length: count }, (_, index) =>
    createValuebet({
      id: `pick-${index + 1}`,
      fixtureId: 2000 + index,
      leagueId: 10 + (index % 5),
      marketId: 20 + (index % 4),
      oddId: 3000 + index,
      marketKey: index % 2 === 0 ? 'match_winner' : 'total_goals',
      selectionKey: index % 2 === 0 ? 'home' : 'over',
      total: index % 2 === 0 ? null : 2.5,
      odd: 1.64 + (index % 5) * 0.06,
      modelProbability: 0.66 + (index % 4) * 0.01,
      confidenceScore: index % 3 === 0 ? 86 : 0.84,
    }),
  );
}

describe('winai schedina selector', () => {
  it('builds the six ticket profiles with natural leg counts and globally unique picks', () => {
    const tickets = buildWinAiSchedinaTickets(createPool(21), NOW);
    const usedPickIds = tickets.flatMap((ticket) => ticket.legs.map((leg) => leg.id));
    const usedFixtureIds = tickets.flatMap((ticket) => ticket.legs.map((leg) => leg.fixtureId));

    expect(tickets.map((ticket) => ticket.kind)).toEqual([
      'singola',
      'doppia',
      'tris',
      'poker',
      'multipla',
      'bomba',
    ]);
    expect(tickets.map((ticket) => ticket.legs.length)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(tickets.every((ticket) => ticket.status === 'ready')).toBe(true);
    expect(new Set(usedPickIds).size).toBe(21);
    expect(new Set(usedFixtureIds).size).toBe(21);
  });

  it('does not duplicate the same fixture inside a single ticket', () => {
    const rows = Array.from({ length: 30 }, (_, index) =>
      createValuebet({
        id: `fixture-pick-${index + 1}`,
        fixtureId: 5000 + Math.floor(index / 2),
        leagueId: 40 + (index % 4),
        oddId: 6000 + index,
        marketKey: index % 2 === 0 ? 'shots_total' : 'corners_total',
        selectionKey: index % 2 === 0 ? 'over' : 'under',
        total: 2.5,
        odd: 1.62 + (index % 4) * 0.05,
        modelProbability: 0.68,
      }),
    );

    const tickets = buildWinAiSchedinaTickets(rows, NOW);

    for (const ticket of tickets) {
      const fixtureIds = ticket.legs.map((leg) => leg.fixtureId);
      expect(new Set(fixtureIds).size).toBe(fixtureIds.length);
    }
  });

  it('computes combined odds and ticket probability as products of the legs', () => {
    const [ticket] = buildWinAiSchedinaTickets(createPool(21), NOW);

    expect(ticket).toBeDefined();
    expect(ticket?.combinedOdd).toBeCloseTo(
      ticket?.legs.reduce((product, leg) => product * (leg.odd ?? 1), 1) ?? 0,
      6,
    );
    expect(ticket?.ticketProbability).toBeCloseTo(
      ticket?.legs.reduce((product, leg) => product * (leg.modelProbability ?? 1), 1) ?? 0,
      6,
    );
  });

  it('marks tickets as insufficient when no valid candidate is available', () => {
    const page = buildWinAiSchedinaPage(
      [
        createValuebet({ id: 'settled', outcome: 'loss' }),
        createValuebet({ id: 'past', kickoffAt: '2026-04-19T18:00:00.000Z' }),
        createValuebet({ id: 'low-odd', odd: 1.12 }),
        createValuebet({ id: 'negative-value', odd: 1.5, modelProbability: 0.5 }),
      ],
      NOW,
    );

    expect(page.candidatesCount).toBe(0);
    expect(page.tickets).toHaveLength(6);
    expect(page.tickets.every((ticket) => ticket.status === 'insufficient')).toBe(true);
    expect(page.tickets.every((ticket) => ticket.legs.length === 0)).toBe(true);
  });

  it('does not let incomplete larger tickets consume picks needed by smaller tickets', () => {
    const tickets = buildWinAiSchedinaTickets(createPool(3), NOW);

    expect(tickets.find((ticket) => ticket.kind === 'bomba')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'multipla')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'poker')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'tris')?.status).toBe('ready');
    expect(tickets.find((ticket) => ticket.kind === 'tris')?.legs).toHaveLength(3);
    expect(tickets.find((ticket) => ticket.kind === 'doppia')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'singola')?.legs).toHaveLength(0);
  });

  it('releases the remaining pick from incomplete middle tickets for singola', () => {
    const tickets = buildWinAiSchedinaTickets(createPool(7), NOW);

    expect(tickets.find((ticket) => ticket.kind === 'bomba')?.legs).toHaveLength(6);
    expect(tickets.find((ticket) => ticket.kind === 'multipla')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'poker')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'tris')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'doppia')?.legs).toHaveLength(0);
    expect(tickets.find((ticket) => ticket.kind === 'singola')?.status).toBe('ready');
    expect(tickets.find((ticket) => ticket.kind === 'singola')?.legs).toHaveLength(1);
  });

  it('falls back to reused fixtures only when independent fixtures cannot complete the ticket', () => {
    const rows = Array.from({ length: 24 }, (_, index) =>
      createValuebet({
        id: `limited-fixture-${index + 1}`,
        fixtureId: 9000 + (index % 6),
        leagueId: 70 + (index % 3),
        oddId: 9100 + index,
        marketId: 120 + index,
        marketKey: `market_${index + 1}`,
        selectionKey: index % 2 === 0 ? 'home' : 'over',
        total: index % 2 === 0 ? null : 2.5,
        odd: 1.55 + (index % 4) * 0.05,
        modelProbability: 0.72 - (index % 3) * 0.01,
        confidenceScore: 0.9,
      }),
    );

    const tickets = buildWinAiSchedinaTickets(rows, NOW);
    const usedIds = tickets.flatMap((ticket) => ticket.legs.map((leg) => leg.id));

    expect(new Set(usedIds).size).toBe(usedIds.length);
    for (const ticket of tickets) {
      const fixtureIds = ticket.legs.map((leg) => leg.fixtureId);
      expect(new Set(fixtureIds).size).toBe(fixtureIds.length);
    }
  });

  it('does not reuse the same semantic pick when row ids differ', () => {
    const rows = [
      ...createPool(6),
      createValuebet({
        id: 'semantic-duplicate',
        fixtureId: 2000,
        leagueId: 10,
        marketId: 20,
        marketKey: 'match_winner',
        selectionKey: 'home',
        total: null,
        odd: 1.9,
        modelProbability: 0.72,
        confidenceScore: 0.9,
      }),
    ];

    const tickets = buildWinAiSchedinaTickets(rows, NOW);
    const selectedIds = tickets.flatMap((ticket) => ticket.legs.map((leg) => leg.id));

    expect(selectedIds.filter((id) => id === 'pick-1' || id === 'semantic-duplicate')).toHaveLength(
      1,
    );
    expect(tickets.find((ticket) => ticket.kind === 'singola')?.status).toBe('insufficient');
  });

  it('does not collapse missing market metadata into one artificial family', () => {
    const noMarketRows = Array.from({ length: 6 }, (_, index) =>
      createValuebet({
        id: `no-market-${index + 1}`,
        fixtureId: 9500 + index,
        leagueId: 95 + index,
        marketId: null,
        marketKey: null,
        marketLabel: null,
        oddId: 9600 + index,
        odd: 1.55,
        modelProbability: 0.75,
        confidenceScore: 0.95,
      }),
    );
    const lowerQualityRows = Array.from({ length: 6 }, (_, index) =>
      createValuebet({
        id: `known-market-${index + 1}`,
        fixtureId: 9700 + index,
        leagueId: 120 + index,
        marketId: 200 + index,
        marketKey: `known_market_${index + 1}`,
        oddId: 9800 + index,
        odd: 1.55,
        modelProbability: 0.7,
        confidenceScore: 0.8,
      }),
    );

    const tickets = buildWinAiSchedinaTickets([...noMarketRows, ...lowerQualityRows], NOW);
    const bomba = tickets.find((ticket) => ticket.kind === 'bomba');

    expect(bomba?.legs.map((leg) => leg.id)).toEqual([
      'no-market-1',
      'no-market-2',
      'no-market-3',
      'no-market-4',
      'no-market-5',
      'no-market-6',
    ]);
  });

  it('uses profile tie-breaks when candidates have equal score', () => {
    const tickets = buildWinAiSchedinaTickets(
      [
        createValuebet({
          id: 'low-edge',
          fixtureId: 9901,
          odd: 2,
          modelProbability: 0.6,
          expectedValue: 0.2,
          edge: 0.02,
          confidenceScore: 0.8,
          createdAt: '2026-04-20T06:00:00.000Z',
        }),
        createValuebet({
          id: 'high-edge',
          fixtureId: 9901,
          odd: 2,
          modelProbability: 0.6,
          expectedValue: 0.2,
          edge: 0.08,
          confidenceScore: 0.8,
          createdAt: '2026-04-20T07:00:00.000Z',
        }),
      ],
      NOW,
    );

    expect(tickets.find((ticket) => ticket.kind === 'singola')?.legs.map((leg) => leg.id)).toEqual([
      'high-edge',
    ]);
  });

  it('lets bomba prefer stable picks while singola keeps the strongest standalone value', () => {
    const stableRows = Array.from({ length: 20 }, (_, index) =>
      createValuebet({
        id: `stable-${index + 1}`,
        fixtureId: 7000 + index,
        leagueId: 80 + index,
        oddId: 9000 + index,
        marketKey: `stable_market_${index + 1}`,
        selectionKey: index % 2 === 0 ? 'home' : 'under',
        total: index % 2 === 0 ? null : 3.5,
        odd: 1.42 + (index % 4) * 0.02,
        modelProbability: 0.75 - (index % 3) * 0.01,
        confidenceScore: 96,
      }),
    );
    const standaloneValue = createValuebet({
      id: 'standalone-value',
      fixtureId: 8000,
      leagueId: 99,
      oddId: 9999,
      marketKey: 'longshot_value',
      odd: 6,
      modelProbability: 0.2,
      expectedValue: 0.5,
      edge: 0.03,
      confidenceScore: 0.45,
    });

    const tickets = buildWinAiSchedinaTickets([...stableRows, standaloneValue], NOW);
    const bomba = tickets.find((ticket) => ticket.kind === 'bomba');
    const singola = tickets.find((ticket) => ticket.kind === 'singola');

    expect(bomba?.legs).toHaveLength(6);
    expect(bomba?.legs.every((leg) => leg.id.startsWith('stable-'))).toBe(true);
    expect(singola?.legs.map((leg) => leg.id)).toEqual(['standalone-value']);
  });
});
