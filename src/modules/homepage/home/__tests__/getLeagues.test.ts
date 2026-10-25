import * as supabase from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { getLeagues } from '../services/getLeagues';
import { LeagueSchema, HomeLeagueWithColorRowSchema } from '../services/schemas';

jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  },
}));

type SupabaseSelectResult = { data: unknown; error: { message: string } | null };

const createClient = (leaguesResult: SupabaseSelectResult) => {
  const selectLeagues = jest.fn().mockResolvedValue(leaguesResult);
  const from = jest.fn((table: string) => {
    if (table === 'home_leagues_with_colors') return { select: selectLeagues };
    return { select: jest.fn().mockResolvedValue({ data: [], error: null }) };
  });
  return { from, selectLeagues };
};

describe('getLeagues', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('throws when supabase client is missing', async () => {
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(null);

    await expect(getLeagues()).rejects.toThrow('Supabase client unavailable');
    expect(logger.error).toHaveBeenCalledWith('Homepage.Home.GetLeagues.Error', {
      reason: 'missing-supabase-client',
    });
  });

  it('throws on query error', async () => {
    const client = createClient({ data: [], error: { message: 'fail' } });
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    await expect(getLeagues()).rejects.toThrow('fail');
    expect(logger.error).toHaveBeenCalledWith('Homepage.Home.GetLeagues.Error', {
      reason: 'query-failed',
      message: 'fail',
    });
  });

  it('surfaces egress quota query error instead of downgrading to []', async () => {
    const quotaMessage =
      'Service for this project is restricted due to the following violations: exceed_egress_quota.';
    const client = createClient({ data: [], error: { message: quotaMessage } });
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    await expect(getLeagues()).rejects.toThrow(quotaMessage);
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
        country_id: 11,
        country_name: 'Italia',
        country_flag: 'https://cdn/flag.png',
        country_code: 'IT',
        country_continent: 'Europe',
        background_color: 'ff0000',
      },
    ];
    const client = createClient({ data: leaguesData, error: null });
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
    expect(client.from).toHaveBeenCalledTimes(1);
    expect(client.from).toHaveBeenCalledWith('home_leagues_with_colors');
    expect(client.from).not.toHaveBeenCalledWith('league_colors');
    expect(client.selectLeagues).toHaveBeenCalledWith(
      'id,name,logo,current_season_name,country_id,country_name,country_flag,country_code,country_continent,background_color',
    );
  });

  it('accepts both legacy and future optional colors without requesting nonexistent columns', async () => {
    const row = {
      id: 85,
      name: 'Name from database',
      logo: null,
      current_season_name: null,
      country_id: null,
      country_name: 'Country from database',
      country_flag: null,
      country_code: null,
      country_continent: null,
      background_color: '123456',
    };
    expect(HomeLeagueWithColorRowSchema.safeParse(row).success).toBe(true);
    expect(LeagueSchema.safeParse({ id: '85' }).success).toBe(true);
    const client = createClient({
      data: [
        {
          ...row,
          gradient_start_color: 'eaf6ff',
          gradient_end_color: '#719ec0',
          logo_backplate_color: 'invalid',
        },
      ],
      error: null,
    });
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);
    await expect(getLeagues()).resolves.toEqual([
      expect.objectContaining({
        id: '85',
        name: row.name,
        country: row.country_name,
        color: '#123456',
        gradient_start_color: '#EAF6FF',
        gradient_end_color: '#719EC0',
        logo_backplate_color: null,
      }),
    ]);
    expect(client.selectLeagues.mock.calls[0][0]).not.toContain('gradient_');
  });

  it('keeps leagues with missing colors and country metadata', async () => {
    const leaguesData = [
      {
        id: 10,
        name: 'Champions Cup',
        logo: 'https://cdn/cup.png',
        current_season_name: '2025/26',
        country_id: null,
        country_name: null,
        country_flag: null,
        country_code: null,
        country_continent: null,
        background_color: null,
      },
    ];
    const client = createClient({ data: leaguesData, error: null });
    (supabase.getSupabaseClient as jest.Mock).mockReturnValue(client);

    await expect(getLeagues()).resolves.toEqual([
      {
        id: '10',
        name: 'Champions Cup',
        logo: 'https://cdn/cup.png',
        color: undefined,
        country: undefined,
        flag: undefined,
        current_season: '2025/26',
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
        country_id: null,
        country_name: 'Europe',
        country_flag: 'https://cdn/eu.png',
        country_code: 'EU',
        country_continent: 'Europe',
        background_color: null,
      },
      {
        id: 7,
        name: 'Serie A',
        logo: 'https://cdn/logo.png',
        current_season_name: '2025/26',
        country_id: 11,
        country_name: 'Italia',
        country_flag: 'https://cdn/flag.png',
        country_code: 'IT',
        country_continent: 'Europe',
        background_color: null,
      },
    ];
    const client = createClient({ data: leaguesData, error: null });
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
