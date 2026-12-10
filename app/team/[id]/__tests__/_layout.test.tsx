import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text as MockText } from 'react-native';

import TeamDetailLayout from '../_layout';

const mockGetTeamHeaderReadModel = jest.fn();
let mockParams: Record<string, string> = { id: '42' };
let mockProviderValue: { setSelectedSeasonKey: (value: string | null) => void } | null = null;

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Slot: () => null,
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/core/supabase', () => ({ supabase: {} }));
jest.mock('@/modules/route-headers/services', () => ({
  getTeamHeaderReadModel: (...args: unknown[]) => mockGetTeamHeaderReadModel(...args),
}));
jest.mock('@/app-lib/team/i18n/register', () => ({
  td: (_key: string, fallback: string) => fallback,
  registerTeamDetailI18n: jest.fn(),
}));
jest.mock('@/app-lib/team/TeamContext', () => {
  return {
    TeamProvider: ({
      children,
      value,
    }: {
      children: React.ReactNode;
      value: {
        competitionScope: { cacheKey: string };
        teamData: { showLeagueRank: boolean };
        setSelectedSeasonKey: (value: string | null) => void;
      };
    }) => {
      mockProviderValue = value as typeof mockProviderValue;
      return (
        <>
          <MockText testID="team-scope">{value.competitionScope.cacheKey}</MockText>
          <MockText testID="rank-visible">{String(value.teamData.showLeagueRank)}</MockText>
          {children}
        </>
      );
    },
  };
});
jest.mock('@/app-lib/team/TeamHeader', () => ({ TeamHeader: () => null }));
jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({
    colors: {
      background: '#000000',
      danger: '#ff0000',
      info: '#00aaff',
      textMuted: '#888888',
      white: '#ffffff',
    },
    radius: { sm: 4 },
    spacing: { sm: 4, lg: 16 },
  }),
}));

describe('TeamDetailLayout request lifecycle', () => {
  beforeEach(() => {
    mockGetTeamHeaderReadModel.mockReset();
    mockParams = { id: '42' };
    mockProviderValue = null;
  });

  it('initializes the exact historical scope and suppresses an unverified rank', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [
        {
          leagueId: 384,
          leagueName: 'Serie A',
          seasonId: 23746,
          seasonName: '2024/25',
          leaguePosition: 17,
        },
      ],
    });
    render(<TeamDetailLayout />);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746'),
    );
    expect(screen.getByTestId('rank-visible').props.children).toBe('false');
  });

  it('does not render a team scope for an unsupported historical request', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [],
    });
    render(<TeamDetailLayout />);
    expect(await screen.findByTestId('team.context.unavailable')).toBeTruthy();
    expect(screen.queryByTestId('team-scope')).toBeNull();
  });

  it('does not mount the destination while its options are loading', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    let finish!: (value: unknown) => void;
    mockGetTeamHeaderReadModel.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<TeamDetailLayout />);
    expect(screen.queryByTestId('team-scope')).toBeNull();
    finish({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [
        { leagueId: 384, leagueName: 'Serie A', seasonId: 23746, seasonName: '2024/25' },
      ],
    });
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746'),
    );
  });

  it('rejects partial contextual params instead of falling back to an aggregate scope', async () => {
    mockParams = { id: '42', leagueId: '384' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [],
    });
    render(<TeamDetailLayout />);
    expect(await screen.findByTestId('team.context.unavailable')).toBeTruthy();
    expect(screen.queryByTestId('team-scope')).toBeNull();
  });

  it('changes the scope when the same team is opened with another season', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [
        { leagueId: 384, leagueName: 'Serie A', seasonId: 23746, seasonName: '2024/25' },
        { leagueId: 384, leagueName: 'Serie A', seasonId: 25533, seasonName: '2025/26' },
      ],
    });
    const view = render(<TeamDetailLayout />);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746'),
    );
    mockParams = { id: '42', leagueId: '384', seasonId: '25533' };
    view.rerender(<TeamDetailLayout />);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:25533'),
    );
  });

  it('allows an intentional season change after contextual entry', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [
        { leagueId: 384, leagueName: 'Serie A', seasonId: 23746, seasonName: '2024/25' },
        { leagueId: 384, leagueName: 'Serie A', seasonId: 25533, seasonName: '2025/26' },
      ],
    });
    render(<TeamDetailLayout />);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746'),
    );
    act(() => mockProviderValue?.setSelectedSeasonKey('name:2025/26'));
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:25533'),
    );
    expect(screen.getByTestId('rank-visible').props.children).toBe('false');
  });

  it('ignores a late response from a previous team request', async () => {
    let finishFirst!: (value: unknown) => void;
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
      )
      .mockResolvedValueOnce({
        teamData: { id: 43, name: 'New' },
        competitionOptions: [
          { leagueId: 384, leagueName: 'Serie A', seasonId: 23746, seasonName: '2024/25' },
        ],
      });
    const view = render(<TeamDetailLayout />);
    mockParams = { id: '43', leagueId: '384', seasonId: '23746' };
    view.rerender(<TeamDetailLayout />);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746'),
    );
    await act(async () => {
      finishFirst({ teamData: { id: 42, name: 'Old' }, competitionOptions: [] });
    });
    expect(screen.getByTestId('team-scope').props.children).toBe('single:384:23746');
  });

  it('aborts the previous header request when the requested season changes', async () => {
    let firstSignal: AbortSignal | undefined;
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel
      .mockImplementationOnce((_id: number, signal: AbortSignal) => {
        firstSignal = signal;
        return new Promise(() => undefined);
      })
      .mockResolvedValueOnce({
        teamData: { id: 42, name: 'Team' },
        competitionOptions: [
          { leagueId: 384, leagueName: 'Serie A', seasonId: 25533, seasonName: '2025/26' },
        ],
      });
    const view = render(<TeamDetailLayout />);
    mockParams = { id: '42', leagueId: '384', seasonId: '25533' };
    view.rerender(<TeamDetailLayout />);
    expect(firstSignal?.aborted).toBe(true);
    await waitFor(() =>
      expect(screen.getByTestId('team-scope').props.children).toBe('single:384:25533'),
    );
  });

  it('shows a loading error rather than falling back when options cannot be loaded', async () => {
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    mockGetTeamHeaderReadModel.mockRejectedValue(new Error('offline'));
    render(<TeamDetailLayout />);
    expect(await screen.findByTestId('screen.team.error')).toBeTruthy();
    expect(screen.getByTestId('team.error.retry')).toBeTruthy();
    expect(screen.queryByTestId('team-scope')).toBeNull();
  });

  it('ends a stalled contextual request with an error and retry', () => {
    jest.useFakeTimers();
    mockParams = { id: '42', leagueId: '384', seasonId: '23746' };
    let firstSignal: AbortSignal | undefined;
    mockGetTeamHeaderReadModel.mockImplementation((_id: number, signal: AbortSignal) => {
      firstSignal ??= signal;
      return new Promise(() => undefined);
    });
    const view = render(<TeamDetailLayout />);
    act(() => jest.advanceTimersByTime(15000));
    expect(screen.getByTestId('screen.team.error')).toBeTruthy();
    expect(screen.getByTestId('team.error.retry')).toBeTruthy();
    expect(firstSignal?.aborted).toBe(true);
    expect(screen.queryByTestId('team-scope')).toBeNull();
    fireEvent.press(screen.getByTestId('team.error.retry'));
    expect(mockGetTeamHeaderReadModel).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('screen.team.error')).toBeNull();
    view.unmount();
    jest.useRealTimers();
  });

  it('keeps the existing aggregate mode for an id-only entry', async () => {
    mockParams = { id: '42' };
    mockGetTeamHeaderReadModel.mockResolvedValue({
      teamData: { id: 42, name: 'Team' },
      competitionOptions: [],
    });
    render(<TeamDetailLayout />);
    await waitFor(() => expect(screen.getByTestId('team-scope').props.children).toBe('all:none'));
  });

  it('aborts the active request on unmount', () => {
    let requestSignal: AbortSignal | undefined;
    mockGetTeamHeaderReadModel.mockImplementation((_teamId: number, signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => undefined);
    });

    const { unmount } = render(<TeamDetailLayout />);

    expect(requestSignal?.aborted).toBe(false);
    unmount();
    expect(requestSignal?.aborted).toBe(true);
  });
});
