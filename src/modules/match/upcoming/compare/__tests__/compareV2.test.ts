import { getCompareV2Payload } from '../services/compareV2';
import { compareV2PayloadFixture } from '../services/compareV2.fixture';

const rpcClient = (response: { data: unknown; error: { message: string } | null }) => ({
  rpc: jest.fn(() => Promise.resolve(response)),
});

describe('getCompareV2Payload', () => {
  it('returns the validated app-safe payload without client probability transforms', async () => {
    const client = rpcClient({ data: [compareV2PayloadFixture], error: null });

    const result = await getCompareV2Payload({ fixtureId: '123', client: client as never });

    expect(client.rpc).toHaveBeenCalledWith('get_compare_v2_fixture_payload_v3', {
      p_fixture_id: 123,
    });
    expect(result?.markets.btts.yes_percent).toBe(60);
    expect(result?.markets.possession.expected_home_percent).toBe(55);
    expect(result?.markets.tackles.expected_total).toBe(22);
    expect(result?.markets.fouls.package_hash).toBe(
      '009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845',
    );
    expect(result?.markets.cc_nogoal_or_under.lines[0]?.yes_percent).toBe(58);
    expect(Object.keys(result?.markets ?? {})).toHaveLength(17);
  });

  it('returns unavailable for no certified emission', async () => {
    const client = rpcClient({ data: [], error: null });
    await expect(
      getCompareV2Payload({ fixtureId: 123, client: client as never }),
    ).resolves.toBeNull();
  });

  it('does not query for an invalid fixture id', async () => {
    const client = rpcClient({ data: [], error: null });
    await expect(
      getCompareV2Payload({ fixtureId: 'not-an-id', client: client as never }),
    ).resolves.toBeNull();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('fails closed for an invalid probability payload', async () => {
    const invalid = structuredClone(compareV2PayloadFixture);
    invalid.markets.btts.yes_percent = 101;
    const client = rpcClient({ data: [invalid], error: null });

    await expect(
      getCompareV2Payload({ fixtureId: 123, client: client as never }),
    ).rejects.toThrow();
  });

  it('refuses a pre-Wave 2A release or a partial Wave 1 payload', async () => {
    const old = { ...structuredClone(compareV2PayloadFixture), serving_contract_version: '2.0.0' };
    const oldClient = rpcClient({ data: [old], error: null });
    await expect(
      getCompareV2Payload({ fixtureId: 123, client: oldClient as never }),
    ).rejects.toThrow();
    const partial = {
      ...structuredClone(compareV2PayloadFixture),
      markets: { ...compareV2PayloadFixture.markets, c06_gng_uo: undefined },
    };
    const partialClient = rpcClient({ data: [partial], error: null });
    await expect(
      getCompareV2Payload({ fixtureId: 123, client: partialClient as never }),
    ).rejects.toThrow();
  });

  it.each([
    'shots',
    'shots_on_target',
    'shotsTotal',
    'shotsOnTarget',
    'corners',
    'saves',
    'offsides',
  ])('fails closed when non-certified Wave 2 market %s is exposed', async (failedMarket) => {
    const leaked = structuredClone(compareV2PayloadFixture) as unknown as {
      markets: Record<string, unknown>;
    };
    leaked.markets[failedMarket] = {};
    const client = rpcClient({ data: [leaked], error: null });

    await expect(
      getCompareV2Payload({ fixtureId: 123, client: client as never }),
    ).rejects.toThrow();
  });

  it('fails closed when the certified Fouls dynamic line changes', async () => {
    const invalid = structuredClone(compareV2PayloadFixture);
    invalid.markets.fouls.line = 24.5;
    const client = rpcClient({ data: [invalid], error: null });

    await expect(getCompareV2Payload({ fixtureId: 123, client: client as never })).rejects.toThrow(
      'Fouls dynamic line mismatch',
    );
  });

  it('surfaces the RPC error without falling back to the legacy engine', async () => {
    const client = rpcClient({ data: null, error: { message: 'permission denied' } });
    await expect(getCompareV2Payload({ fixtureId: 123, client: client as never })).rejects.toThrow(
      'permission denied',
    );
  });
});
