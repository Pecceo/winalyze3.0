import {
  deriveWinAiModelProbability,
  fetchWinAiSchedinaPage,
  fetchWinAiValuebetsPage,
  normalizeWinAiBankrollBetsPage,
  normalizeWinAiOutcome,
  normalizeWinAiValuebetsPage,
} from '../services/queries';

describe('winai queries normalization', () => {
  it('normalizes outcomes from boolean, text and null inputs', () => {
    expect(normalizeWinAiOutcome(true)).toBe('win');
    expect(normalizeWinAiOutcome(false)).toBe('loss');
    expect(normalizeWinAiOutcome('VOID')).toBe('void');
    expect(normalizeWinAiOutcome(null)).toBe('pending');
  });

  it('derives model probability from explicit value, edge and expected value', () => {
    expect(deriveWinAiModelProbability({ modelProbability: 0.61, odd: 2.1 })).toBe(0.61);
    expect(deriveWinAiModelProbability({ odd: 2, edge: 0.08 })).toBeCloseTo(0.58, 5);
    expect(deriveWinAiModelProbability({ odd: 2, expectedValue: 0.3 })).toBeCloseTo(0.65, 5);
    expect(deriveWinAiModelProbability({ odd: 1 })).toBeNull();
  });

  it('sorts pending valuebets by createdAt desc and keeps oddId in the payload', () => {
    const page = normalizeWinAiValuebetsPage({
      items: [
        {
          id: 1,
          fixtureId: 11,
          oddId: 20,
          selectionKey: 'over',
          total: 2.5,
          odd: 2.1,
          createdAt: '2026-04-01T10:00:00.000Z',
        },
        {
          id: 2,
          fixtureId: 12,
          oddId: 21,
          selectionKey: 'under',
          total: 3.5,
          odd: 1.9,
          createdAt: '2026-04-03T10:00:00.000Z',
        },
      ],
      nextCursor: 'abc',
      totalMatching: 2,
    });

    expect(page.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(page.items[0]?.oddId).toBe(21);
    expect(page.nextCursor).toBe('abc');
    expect(page.totalMatching).toBe(2);
  });

  it('hydrates missing valuebet country flags from the league relationship used by home', async () => {
    const inMock = jest.fn().mockResolvedValue({
      data: [
        {
          id: 10,
          countries: {
            flag_image: 'https://cdn.example/flags/it.png',
          },
        },
      ],
      error: null,
    });
    const selectMock = jest.fn(() => ({ in: inMock }));
    const fromMock = jest.fn(() => ({ select: selectMock }));
    const rpcMock = jest.fn().mockResolvedValue({
      data: {
        items: [
          {
            id: 1,
            fixtureId: 11,
            leagueId: 10,
            oddId: 20,
            selectionKey: 'over',
            total: 2.5,
            odd: 2.1,
            createdAt: '2026-04-01T10:00:00.000Z',
          },
        ],
        nextCursor: null,
        totalMatching: 1,
      },
      error: null,
    });

    const page = await fetchWinAiValuebetsPage(
      {},
      {
        client: {
          from: fromMock,
          rpc: rpcMock,
        } as never,
      },
    );

    expect(fromMock).toHaveBeenCalledWith('leagues');
    expect(selectMock).toHaveBeenCalledWith('id,countries!fk_leagues_country(flag_image)');
    expect(inMock).toHaveBeenCalledWith('id', [10]);
    expect(page.items[0]?.leagueCountryFlag).toBe('https://cdn.example/flags/it.png');
  });

  it('fetches schedina candidates from the dedicated RPC and builds tickets', async () => {
    const rpcMock = jest.fn().mockResolvedValue({
      data: {
        items: Array.from({ length: 21 }, (_, index) => ({
          id: index + 1,
          fixtureId: 2000 + index,
          leagueId: 10 + (index % 5),
          oddId: 3000 + index,
          marketId: 20 + (index % 4),
          marketKey: index % 2 === 0 ? 'match_winner' : 'total_goals',
          selectionKey: index % 2 === 0 ? 'home' : 'over',
          total: index % 2 === 0 ? null : 2.5,
          odd: 1.62 + (index % 5) * 0.05,
          outcome: 'pending',
          createdAt: '2026-04-20T10:00:00.000Z',
          kickoffAt: '2099-04-21T18:00:00.000Z',
          fixtureLabel: `Team ${index} vs Rival ${index}`,
          leagueName: 'Serie A',
          leagueCountryFlag: 'https://cdn.example/flags/it.png',
          modelProbability: 0.68,
          confidenceScore: index % 2 === 0 ? 84 : 0.82,
        })),
        nextCursor: null,
        totalMatching: 21,
      },
      error: null,
    });

    const page = await fetchWinAiSchedinaPage(
      { limit: 12 },
      {
        client: {
          rpc: rpcMock,
        } as never,
      },
    );

    expect(rpcMock).toHaveBeenCalledWith('get_winai_schedina_candidates', { limit_count: 12 });
    expect(page.candidatesCount).toBe(21);
    expect(page.tickets.map((ticket) => ticket.legs.length)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('uses the expanded schedina candidate limit by default', async () => {
    const rpcMock = jest.fn().mockResolvedValue({
      data: {
        items: [],
        nextCursor: null,
        totalMatching: 0,
      },
      error: null,
    });

    const page = await fetchWinAiSchedinaPage(
      {},
      {
        client: {
          rpc: rpcMock,
        } as never,
      },
    );

    expect(rpcMock).toHaveBeenCalledWith('get_winai_schedina_candidates', { limit_count: 240 });
    expect(page.candidatesCount).toBe(0);
    expect(page.tickets.every((ticket) => ticket.status === 'insufficient')).toBe(true);
  });

  it('sorts bankroll history by settledAt desc and keeps only settled outcomes', () => {
    const page = normalizeWinAiBankrollBetsPage({
      items: [
        {
          id: 1,
          fixtureId: 11,
          marketId: 8,
          marketLabel: 'Double Chance',
          selectionKey: 'yes',
          outcome: 'win',
          odd: 2.1,
          createdAt: '2026-04-01T10:00:00.000Z',
          settledAt: '2026-04-05T10:00:00.000Z',
        },
        {
          id: 2,
          fixtureId: 12,
          marketId: 9,
          marketLabel: 'BTTS',
          selectionKey: 'no',
          outcome: 'loss',
          odd: 1.9,
          createdAt: '2026-04-02T10:00:00.000Z',
          settledAt: '2026-04-06T10:00:00.000Z',
        },
      ],
      nextCursor: 'bankroll-cursor',
      totalMatching: 2,
    });

    expect(page.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(page.items[0]?.settledAt).toBe('2026-04-06T10:00:00.000Z');
    expect(page.totalMatching).toBe(2);
  });
});
