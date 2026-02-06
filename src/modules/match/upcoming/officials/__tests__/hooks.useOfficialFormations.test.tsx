// Descrizione: Test per l'hook useOfficialFormations (lineups ufficiali/possibili e analytics)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useOfficialFormations } from '../hooks/useOfficialFormations';
import * as lineups from '../services/fetchLineupsWithPlayers';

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
    date: '2026-02-02T20:45:00Z',
  } as unknown as {
    id: string;
    home_team_id: string;
    away_team_id: string;
    status: string;
    date: string;
  };

  it('marks lineups as confirmed when last_updated is within 90 minutes of kickoff', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce({
      ok: true,
      noOfficial: false,
      data: [
        {
          team_id: 't1',
          player_id: '10',
          formation_field: '1:1',
          last_updated: '2026-02-02T20:15:00Z',
          player: { id: '10', team_id: 't1', display_name: 'H', jersey: '9' },
        },
        {
          team_id: 't2',
          player_id: '20',
          formation_field: '1:2',
          last_updated: '2026-02-02T20:15:00Z',
          player: { id: '20', team_id: 't2', display_name: 'A', jersey: '8' },
        },
      ],
    } as never);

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

  it('marks lineups as possible when last_updated is too early', async () => {
    jest.spyOn(lineups, 'fetchLineupsWithPlayers').mockResolvedValueOnce({
      ok: true,
      noOfficial: false,
      data: [
        {
          team_id: 't1',
          player_id: '10',
          formation_field: '1:1',
          last_updated: '2026-01-31T15:57:00Z',
          player: { id: '10', team_id: 't1', display_name: 'H', jersey: '9' },
        },
      ],
    } as never);

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useOfficialFormations({ matchData }), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isOfficialLineup).toBe(false);
    expect(result.current.hasData).toBe(true);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Fetch.Success',
      expect.objectContaining({ official: false }),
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
          last_updated: '2026-02-02T18:00:00Z',
          player: { id: '10', display_name: 'H', jersey: '9', team_id: 'unknown' },
        },
      ],
    } as never);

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
