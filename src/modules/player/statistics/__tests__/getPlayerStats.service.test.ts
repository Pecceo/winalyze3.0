import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import type { SupabaseClientType } from '@/core/supabase';

import { getPlayerStats } from '../services/getPlayerStats';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockMaybeSingle = jest.fn();

const mockSupabase = {
  from: mockFrom,
} as unknown as SupabaseClientType;

(mockFrom as unknown as jest.Mock).mockImplementation(() => ({ select: mockSelect }));
(mockSelect as unknown as jest.Mock).mockImplementation(() => ({ eq: mockEq }));
(mockEq as unknown as jest.Mock).mockImplementation(() => ({ maybeSingle: mockMaybeSingle }));

describe('getPlayerStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMaybeSingle.mockReset();
  });

  it('returns parsed data on success (avg)', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { player_id: '1', shots_total_avg: 1 },
      error: null,
    });

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client: mockSupabase,
    });
    expect(res).toEqual(expect.objectContaining({ player_id: '1', shots_total_avg: 1 }));
    expect(logger.info).toHaveBeenCalled();
  });

  it('falls back from per90 to avg when per90 fetch errors', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'per90 err' } });
    mockMaybeSingle.mockResolvedValueOnce({
      data: { player_id: '1', shots_total_avg: 2 },
      error: null,
    });

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: true,
      client: mockSupabase,
    });
    expect(res).toEqual(expect.objectContaining({ shots_total_avg: 2 }));
    expect(track).toHaveBeenCalledWith('Player.Statistics.Per90.FallbackToAvg');
  });

  it('returns null and logs on fetch error (no fallback)', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'avg err' } });

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client: mockSupabase,
    });
    expect(res).toBeNull();
    expect(track).toHaveBeenCalledWith('Player.Statistics.Error', expect.any(Object));
    expect(logger.error).toHaveBeenCalled();
  });

  it('returns null on zod parse error', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { player_id: '1', shots_total_avg: 'oops' },
      error: null,
    });

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client: mockSupabase,
    });
    expect(res).toBeNull();
    expect(track).toHaveBeenCalledWith(
      'Player.Statistics.Error',
      expect.objectContaining({ code: 'zod' }),
    );
  });
});
