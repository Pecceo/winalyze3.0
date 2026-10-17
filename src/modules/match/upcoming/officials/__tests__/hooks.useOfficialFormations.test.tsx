// Descrizione: Test per l'hook useOfficialFormations (classificazione stato + fallback).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useOfficialFormations } from '../hooks/useOfficialFormations';
import * as lineups from '../services/fetchLineupsWithPlayers';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/i18n', () => ({ getLocale: () => 'it', t: (_k: string, d: string) => d }));
// Nessun client Supabase: i fetch di fallback tornano vuoti (non bloccanti).
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => null,
  mapSupabaseError: (e: unknown) => ({ code: 'unknown', error: e }),
}));

const futureIso = (minutes: number) => new Date(Date.now() + minutes * 60000).toISOString();

describe('useOfficialFormations', () => {
  const createWrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return { wrapper };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const twoPlayers = {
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
  } as never;

  it('shows a probable lineup when kickoff is far and the match has not started', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce(twoPlayers);
    const matchData = {
      id: 'm1',
      home_team_id: 't1',
      away_team_id: 't2',
      status: 'NS',
      date: futureIso(180),
    } as never;

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('probable');
    expect(result.current.isOfficialLineup).toBe(false);
    expect(result.current.hasData).toBe(true);
    expect(result.current.homePlayers).toHaveLength(1);
    expect(result.current.awayPlayers).toHaveLength(1);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Success',
      expect.objectContaining({ official: false, status: 'probable' }),
    );
  });

  it('marks the lineup official once the match has started', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce(twoPlayers);
    const matchData = {
      id: 'm2',
      home_team_id: 't1',
      away_team_id: 't2',
      status: 'FT',
      date: futureIso(-120),
    } as never;

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('official');
    expect(result.current.isOfficialLineup).toBe(true);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Success',
      expect.objectContaining({ official: true, status: 'official' }),
    );
  });

  it('reports empty when there is no lineup and no fallback data', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce({
      ok: true,
      noOfficial: true,
      data: [],
    } as never);
    const matchData = {
      id: 'm3',
      home_team_id: 't1',
      away_team_id: 't2',
      status: 'NS',
      date: futureIso(180),
    } as never;

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasData).toBe(false);
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.status).toBe('none');
  });
});
