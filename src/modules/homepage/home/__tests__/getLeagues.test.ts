import * as supabase from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { getLeagues } from '../services/getLeagues';

jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  },
}));

type SupabaseSelectResult = { data: unknown; error: { message: string } | null };

const createClient = (leaguesResult: SupabaseSelectResult, colorsResult: SupabaseSelectResult) => {
  const selectLeagues = jest.fn().mockResolvedValue(leaguesResult);
  const selectColors = jest.fn().mockResolvedValue(colorsResult);
  const from = jest.fn((table: string) => {
    if (table === 'leagues') return { select: selectLeagues };
    if (table === 'league_colors') return { select: selectColors };
    return { select: jest.fn().mockResolvedValue({ data: [], error: null }) };
  });
  return { from, selectLeagues, selectColors };
};

describe('getLeagues', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns [] when supabase client is missing', async () => {
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(null);

    const result = await getLeagues();

    expect(result).toEqual([]);
    expect(logger.error).toHaveBeenCalledWith('Homepage.Home.GetLeagues.Error', {
      reason: 'missing-supabase-client',
    });
  });

  it('returns [] on query error', async () => {
    const client = createClient(
      { data: [], error: { message: 'fail' } },
      { data: [], error: null },
    );
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    const result = await getLeagues();

    expect(result).toEqual([]);
    expect(logger.error).toHaveBeenCalledWith('Homepage.Home.GetLeagues.Error', {
      reason: 'query-failed',
      message: 'fail',
    });
  });

  it('downgrades egress quota query error to warn', async () => {
    const quotaMessage =
      'Service for this project is restricted due to the following violations: exceed_egress_quota.';
    const client = createClient(
      { data: [], error: { message: quotaMessage } },
      { data: [], error: null },
    );
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    const result = await getLeagues();

    expect(result).toEqual([]);
    expect(logger.warn).toHaveBeenCalledWith('Homepage.Home.GetLeagues.Warn', {
      reason: 'service-restricted',
      queryReason: 'query-failed',
      code: 'exceed_egress_quota',
      message: quotaMessage,
    });
    expect(logger.error).not.toHaveBeenCalledWith(
      'Homepage.Home.GetLeagues.Error',
      expect.objectContaining({ message: quotaMessage }),
    );
  });

  it('maps colors and flags', async () => {
    const leaguesData = [
      {
        id: 7,
        name: 'Serie A',
        logo: 'https://cdn/logo.png',
        current_season_name: '2024/25',
        countries: {
          id: 11,
          name: 'Italia',
          flag_image: 'https://cdn/flag.png',
          code: 'IT',
          continent: 'Europe',
        },
      },
    ];
    const colorsData = [{ id: 7, background_color: 'ff0000' }];
    const client = createClient(
      { data: leaguesData, error: null },
      { data: colorsData, error: null },
    );
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    const result = await getLeagues();

    expect(result).toEqual([
      {
        id: '7',
        name: 'Serie A',
        logo: 'https://cdn/logo.png',
        color: '#ff0000',
        country: 'Italia',
        country_id: 11,
        country_code: 'IT',
        country_continent: 'Europe',
        flag: 'https://cdn/flag.png',
        current_season: '2024/25',
      },
    ]);
  });

  it('returns [] when aborted before fetch', async () => {
    const controller = new AbortController();
    controller.abort();

    const result = await getLeagues({ signal: controller.signal });

    expect(result).toEqual([]);
    expect(supabase.getSupabaseClient).not.toHaveBeenCalled();
  });

  it('filters the hidden league 1371 from homepage results', async () => {
    const leaguesData = [
      {
        id: 1371,
        name: 'UEFA Europa League Play-offs',
        logo: 'https://cdn/europa.png',
        current_season_name: '2025/26',
        countries: {
          id: null,
          name: 'Europe',
          flag_image: 'https://cdn/eu.png',
          code: 'EU',
          continent: 'Europe',
        },
      },
      {
        id: 7,
        name: 'Serie A',
        logo: 'https://cdn/logo.png',
        current_season_name: '2025/26',
        countries: {
          id: 11,
          name: 'Italia',
          flag_image: 'https://cdn/flag.png',
          code: 'IT',
          continent: 'Europe',
        },
      },
    ];
    const client = createClient({ data: leaguesData, error: null }, { data: [], error: null });
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    const result = await getLeagues();

    expect(result).toEqual([
      expect.objectContaining({
        id: '7',
        name: 'Serie A',
      }),
    ]);
    expect(result.find((league) => league.id === '1371')).toBeUndefined();
  });
});
