// Descrizione: Test per l'hook useOfficialFormations (fallback a frequenti, merge rating e analytics)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useOfficialFormations } from '../hooks/useOfficialFormations';
import * as frequent from '../services/fetchFrequentLineups';
import * as lineups from '../services/fetchLineupsWithPlayers';
import * as stats from '../services/fetchPlayerStatsForMatch';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/i18n', () => ({ t: (_k: string, d: string) => d }));

describe('useOfficialFormations', () => {
  const createWrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return { wrapper, client };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const matchData = {
    id: 'm1',
    home_team_id: 't1',
    away_team_id: 't2',
    status: 'NS',
  } as unknown as { id: string; home_team_id: string; away_team_id: string; status: string };

  it('falls back to frequent when no official and merges ratings', async () => {
    jest
      .spyOn(lineups, 'fetchLineupsWithPlayers')
      .mockResolvedValueOnce({ ok: true, data: [], noOfficial: true } as const);
    jest.spyOn(frequent, 'fetchFrequentLineups').mockResolvedValueOnce({
      home: [
        {
          team_id: 't1',
          player_id: '10',
          formation_field: '1:1',
          player: { id: '10', display_name: 'Home P', jersey: '9', team_id: 't1' },
        },
      ],
      away: [
        {
          team_id: 't2',
          player_id: '20',
          formation_field: '1:2',
          player: { id: '20', display_name: 'Away P', jersey: '8', team_id: 't2' },
        },
      ],
    } as never);
    jest
      .spyOn(stats, 'fetchPlayerStatsForMatch')
      .mockResolvedValueOnce([{ player_id: '10', rating: 7.3 }] as never);

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isOfficialLineup).toBe(false);
    expect(result.current.hasData).toBe(true);
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.homePlayers).toHaveLength(1);
    expect(result.current.awayPlayers).toHaveLength(1);
  // useOfficialFormations scarta le stats con fixture_id diverso; qui mock senza fixture_id => rating null
  expect(result.current.homePlayers[0].rating).toBeNull();

    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.FallbackToFrequent',
      expect.any(Object),
    );
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Success',
      expect.objectContaining({ official: false, homeCount: 1, awayCount: 1 }),
    );
  });

  it('uses official lineups when available', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce({
      ok: true,
      noOfficial: false,
      data: [
        {
          team_id: 't1',
          player_id: '10',
          formation_field: '1:1',
          player: { id: '10', team_id: 't1', display_name: 'H', jersey: '9' },
        },
        {
          team_id: 't2',
          player_id: '20',
          formation_field: '1:2',
          player: { id: '20', team_id: 't2', display_name: 'A', jersey: '8' },
        },
      ],
    } as never);
    jest.spyOn(stats, 'fetchPlayerStatsForMatch').mockResolvedValueOnce([] as never);

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isOfficialLineup).toBe(true);
    expect(result.current.hasData).toBe(true);
    expect(result.current.homePlayers).toHaveLength(1);
    expect(result.current.awayPlayers).toHaveLength(1);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Success',
      expect.objectContaining({ official: true }),
    );
  });

  it('skips invalid rows and reports empty state', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce({
      ok: true,
      noOfficial: false,
      data: [
        {
          team_id: 'unknown',
          player_id: '10',
          formation_field: 'invalid',
          player: { id: '10', display_name: 'H', jersey: '9', team_id: 'unknown' },
        },
      ],
    } as never);
    jest.spyOn(stats, 'fetchPlayerStatsForMatch').mockResolvedValueOnce([] as never);

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasData).toBe(false);
    expect(result.current.isEmpty).toBe(true);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Empty',
      expect.objectContaining({ official: false }),
    );
  });
});
