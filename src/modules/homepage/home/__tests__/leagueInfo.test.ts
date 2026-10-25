import { getLeagueInfo } from '../services/leagueInfo';

const mockFrom = jest.fn();
const mockHeader = jest.fn();
jest.mock('@/core/supabase', () => ({ getSupabaseClient: () => ({ from: mockFrom }) }));
jest.mock('@/modules/route-headers/services', () => ({
  getLeagueHeaderReadModel: (...args: unknown[]) => mockHeader(...args),
}));

function query(data: unknown) {
  const builder: Record<string, unknown> = {};
  ['select', 'eq', 'lt', 'order', 'limit', 'single'].forEach((key) => {
    builder[key] = jest.fn(() => builder);
  });
  builder.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve({ data, error: null }).then(resolve);
  return builder;
}

describe('league info champion', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHeader.mockResolvedValue({ leagueData: { id: '8', name: 'Premier League' } });
  });
  it('rejects invalid and hidden ids without querying', async () => {
    expect(await getLeagueInfo(1371)).toBeNull();
    expect(await getLeagueInfo(NaN)).toBeNull();
    expect(mockHeader).not.toHaveBeenCalled();
  });
  it('uses the final winner of a completed season', async () => {
    mockFrom
      .mockReturnValueOnce(query([{ id: 1, name: '2025/2026', data: { finished: true } }]))
      .mockReturnValueOnce(query([{ team_id: 19, played: 38 }]))
      .mockReturnValueOnce(query({ name: 'Arsenal', logo: null }));
    expect((await getLeagueInfo(8))?.champion).toEqual({
      name: 'Arsenal',
      logo: null,
      season: '2025/2026',
    });
  });
  it('does not infer a champion from ambiguous group winners', async () => {
    mockFrom
      .mockReturnValueOnce(query([{ id: 1, name: 'Previous', data: { finished: true } }]))
      .mockReturnValueOnce(
        query([
          { team_id: 19, played: 38 },
          { team_id: 8, played: 38 },
        ]),
      );
    expect((await getLeagueInfo(8))?.champion).toBeNull();
    expect(mockFrom).toHaveBeenCalledTimes(2);
  });
  it('does not treat an unfinished season as a championship result', async () => {
    mockFrom.mockReturnValueOnce(query([{ id: 1, data: { finished: false } }]));
    expect((await getLeagueInfo(8))?.champion).toBeNull();
    expect(mockFrom).toHaveBeenCalledTimes(1);
  });
  it('keeps unsupported competition formats without an inferred winner', async () => {
    expect((await getLeagueInfo(181))?.champion).toBeNull();
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
