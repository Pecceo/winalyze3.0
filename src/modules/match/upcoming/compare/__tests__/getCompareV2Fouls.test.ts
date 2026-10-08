import { getCompareV2Fouls } from '../services/getCompareV2Fouls';


const market = {
  selector_id: 'fouls',
  family: 'FOULS_FT',
  period: 'FT',
  scope: 'match',
  status: 'READY',
  provenance_hash: 'a'.repeat(64),
  package_hash: '009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845',
  expected_home: 12.1,
  expected_away: 13.1,
  expected_total: 25.2,
  line: 25.5,
  over_percent: 44.4,
  under_percent: 55.6,
};

function clientWith(data: unknown, error: unknown = null) {
  const request = Promise.resolve({ data, error });
  return {
    rpc: jest.fn(() => request),
  };
}

function payload(markets: Record<string, unknown> = { fouls: market }) {
  return [{
    fixture_id: 99,
    serving_contract_version: '3.0.0',
    readiness: 'READY',
    markets,
  }];
}

describe('getCompareV2Fouls', () => {
  it('returns the certified fouls-only Wave 2A market', async () => {
    const client = clientWith(payload());
    await expect(
      getCompareV2Fouls({ fixtureId: '99', client: client as never }),
    ).resolves.toEqual(market);
    expect(client.rpc).toHaveBeenCalledWith('get_compare_v2_fixture_payload_v3', {
      p_fixture_id: 99,
    });
  });

  it.each(['shots', 'shots_on_target', 'shotsTotal', 'shotsOnTarget', 'corners', 'saves', 'offsides'])(
    'rejects leaked failed market %s',
    async (failedMarket) => {
      await expect(
        getCompareV2Fouls({
          fixtureId: '99',
          client: clientWith(payload({ fouls: market, [failedMarket]: {} })) as never,
        }),
      ).rejects.toThrow('Non-certified Wave 2 market exposed');
    },
  );

  it('rejects a changed dynamic line', async () => {
    await expect(
      getCompareV2Fouls({
        fixtureId: '99',
        client: clientWith(payload({ fouls: { ...market, line: 24.5 } })) as never,
      }),
    ).rejects.toThrow('dynamic line mismatch');
  });

  it('returns null when no certified emission is available', async () => {
    await expect(
      getCompareV2Fouls({ fixtureId: '99', client: clientWith([]) as never }),
    ).resolves.toBeNull();
  });
});
