// File: src/modules/match/upcoming/headtohead/__tests__/useHeadToHead.test.tsx
// Descrizione: Test dell'hook di orchestrazione del testa a testa.
// Responsabilità: Verificare assemblaggio del modello, innesto di gol e continuità, stati di caricamento, edge case di falsy-zero e errori nelle query dipendenti.
// Utilizzo: Regressione su useHeadToHead.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useHeadToHead } from '../hooks/useHeadToHead';
import { getBaselineMatches } from '../services/getBaselineMatches';
import { getHeadToHeadGoals } from '../services/getHeadToHeadGoals';
import { getHeadToHeadMeetings } from '../services/getHeadToHeadMeetings';
import { getSquadContinuity } from '../services/getSquadContinuity';
import { getTeamRivalry } from '../services/getTeamRivalry';

jest.mock('../services/getHeadToHeadMeetings', () => ({
  getHeadToHeadMeetings: jest.fn(),
}));
jest.mock('../services/getHeadToHeadGoals', () => ({
  getHeadToHeadGoals: jest.fn(),
}));
jest.mock('../services/getSquadContinuity', () => ({
  getSquadContinuity: jest.fn(),
}));
jest.mock('../services/getBaselineMatches', () => ({
  getBaselineMatches: jest.fn(),
}));
jest.mock('../services/getTeamRivalry', () => ({
  getTeamRivalry: jest.fn(),
}));

const meetingsMock = getHeadToHeadMeetings as jest.Mock;
const goalsMock = getHeadToHeadGoals as jest.Mock;
const continuityMock = getSquadContinuity as jest.Mock;
const baselineMock = getBaselineMatches as jest.Mock;
const rivalryMock = getTeamRivalry as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const baseMeeting = {
  fixtureId: 1,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: 10,
  awayTeamId: 20,
  scoreHome: 3,
  scoreAway: 1,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  meetingsMock.mockResolvedValue([baseMeeting]);
  goalsMock.mockResolvedValue(new Map([[1, [{ minute: 47, teamId: 10, penalty: false }]]]));
  continuityMock.mockResolvedValue(new Map([[1, 0.8]]));
  baselineMock.mockResolvedValue({ home: [], away: [] });
  rivalryMock.mockResolvedValue({ status: 'not_listed' });
});

describe('useHeadToHead()', () => {
  it('innesta gol e continuita nelle sfide', async () => {
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());

    const meeting = result.current.model?.meetings[0];
    expect(meeting?.goals).toEqual([{ minute: 47, teamId: 10, penalty: false }]);
    expect(meeting?.continuity).toBe(0.8);
    expect(result.current.model?.orientation).toEqual({ homeTeamId: 10, awayTeamId: 20 });
  });

  it('espone una rivalita registrata separatamente dal modello storico', async () => {
    rivalryMock.mockResolvedValue({
      status: 'listed',
      lastUpdated: '2026-08-10T15:58:15Z',
    });
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.rivalry.status).toBe('listed'));
    expect(result.current.isError).toBe(false);
  });

  it('lascia goals a null quando gli eventi non coprono la sfida', async () => {
    goalsMock.mockResolvedValue(new Map());
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());
    expect(result.current.model?.meetings[0]?.goals).toBeNull();
  });

  it('lascia continuity a null quando le formazioni mancano', async () => {
    continuityMock.mockResolvedValue(new Map());
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());
    expect(result.current.model?.meetings[0]?.continuity).toBeNull();
  });

  it('produce un modello vuoto ma valido senza precedenti', async () => {
    meetingsMock.mockResolvedValue([]);
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.model?.meetings).toEqual([]);
    expect(goalsMock).not.toHaveBeenCalled();
  });

  it('espone l errore delle sfide', async () => {
    meetingsMock.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    // Il servizio rifiuta a ogni chiamata: con retry: 1 la query ritenta una
    // volta prima di arrendersi, quindi il timeout deve coprire quel ritardo.
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 3000 });
    expect(result.current.error?.message).toBe('boom');
  });

  it('non parte senza identificativi squadra', () => {
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '', awayTeamId: '' }), {
      wrapper,
    });
    expect(meetingsMock).not.toHaveBeenCalled();
    expect(result.current.model).toBeNull();
  });

  it('non parte se manca anche un solo identificativo squadra', () => {
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '', awayTeamId: '20' }), {
      wrapper,
    });
    expect(meetingsMock).not.toHaveBeenCalled();
    expect(result.current.model).toBeNull();
  });

  it('innesta gol e continuita per fixture distinti senza scambiarli', async () => {
    const meetingA = { ...baseMeeting, fixtureId: 101 };
    const meetingB = { ...baseMeeting, fixtureId: 202 };
    const meetingC = { ...baseMeeting, fixtureId: 303 };
    meetingsMock.mockResolvedValue([meetingA, meetingB, meetingC]);
    goalsMock.mockResolvedValue(new Map([[101, [{ minute: 12, teamId: 10, penalty: false }]]]));
    continuityMock.mockResolvedValue(new Map([[202, 0.42]]));

    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());

    const meetings = result.current.model?.meetings ?? [];
    const byFixture = new Map(meetings.map((meeting) => [meeting.fixtureId, meeting]));

    // fixture 101: presente solo nella mappa gol.
    expect(byFixture.get(101)?.goals).toEqual([{ minute: 12, teamId: 10, penalty: false }]);
    expect(byFixture.get(101)?.continuity).toBeNull();

    // fixture 202: presente solo nella mappa continuita.
    expect(byFixture.get(202)?.goals).toBeNull();
    expect(byFixture.get(202)?.continuity).toBe(0.42);

    // fixture 303: assente da entrambe le mappe.
    expect(byFixture.get(303)?.goals).toBeNull();
    expect(byFixture.get(303)?.continuity).toBeNull();
  });

  it('non chiama il servizio di continuita senza precedenti', async () => {
    meetingsMock.mockResolvedValue([]);
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(continuityMock).not.toHaveBeenCalled();
  });

  it('espone l errore del baseline', async () => {
    baselineMock.mockRejectedValue(new Error('baseline-boom'));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    // Stesso discorso del test precedente: un solo retry aggiunge circa un
    // secondo di backoff prima che isError diventi true.
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 3000 });
    expect(result.current.error?.message).toBe('baseline-boom');
  });

  it('mantiene la stessa identita del modello a parita di props', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const stableWrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(
      () => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }),
      { wrapper: stableWrapper },
    );

    await waitFor(() => expect(result.current.model).not.toBeNull());
    const firstModel = result.current.model;

    rerender({});

    expect(result.current.model).toBe(firstModel);
  });

  it('preserva continuita esattamente a zero invece di convertirla a null', async () => {
    continuityMock.mockResolvedValue(new Map([[1, 0]]));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());

    const meeting = result.current.model?.meetings[0];
    expect(meeting?.continuity).toBe(0);
    expect(meeting?.continuity).not.toBeNull();
  });

  it('non espone errore quando il servizio di gol fallisce', async () => {
    goalsMock.mockRejectedValue(new Error('goals-boom'));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull(), { timeout: 3000 });

    expect(result.current.isError).toBe(false);
    expect(result.current.model).not.toBeNull();
    expect(result.current.model?.meetings[0]?.goals).toBeNull();
  });

  it('mantiene la schermata utilizzabile e distingue unknown se il lookup rivalita fallisce', async () => {
    rivalryMock.mockRejectedValue(new Error('rivalry-boom'));
    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());
    await waitFor(() => expect(rivalryMock).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(result.current.rivalry.status).toBe('unknown');
    expect(result.current.isError).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('distingue uno 0-0 senza eventi (coperto, senza gol) da un risultato diverso senza eventi (dato mancante)', async () => {
    const goalless = { ...baseMeeting, fixtureId: 501, scoreHome: 0, scoreAway: 0 };
    const scored = { ...baseMeeting, fixtureId: 502, scoreHome: 2, scoreAway: 1 };
    meetingsMock.mockResolvedValue([goalless, scored]);
    goalsMock.mockResolvedValue(new Map());

    const { result } = renderHook(() => useHeadToHead({ homeTeamId: '10', awayTeamId: '20' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.model).not.toBeNull());

    const meetings = result.current.model?.meetings ?? [];
    const byFixture = new Map(meetings.map((meeting) => [meeting.fixtureId, meeting]));

    // 0-0 senza voce nella mappa: la sfida è realmente coperta, solo senza gol da elencare.
    expect(byFixture.get(501)?.goals).toEqual([]);
    // 2-1 senza voce nella mappa: qui mancano davvero i dati, non è un pareggio a reti bianche.
    expect(byFixture.get(502)?.goals).toBeNull();
  });
});
