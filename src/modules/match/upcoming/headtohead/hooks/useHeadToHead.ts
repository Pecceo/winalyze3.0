// File: src/modules/match/upcoming/headtohead/hooks/useHeadToHead.ts
// Descrizione: Orchestratore che assembla il modello di dominio del testa a testa.
// Responsabilità: Coordinare le query e innestare gol, continuità e contesto rivalità.
// Utilizzo: Unico punto di accesso ai dati per le views del modulo.

import { useMemo } from 'react';

import {
  useHeadToHeadBaselineQuery,
  useHeadToHeadContinuityQuery,
  useHeadToHeadGoalsQuery,
  useHeadToHeadMeetingsQuery,
  useHeadToHeadRivalryQuery,
} from '../services/queries';
import type { H2HRivalryStatus, HeadToHeadModel } from '../types/domain';

export type UseHeadToHeadParams = {
  homeTeamId: string;
  awayTeamId: string;
  enabled?: boolean;
};

export type UseHeadToHeadResult = {
  model: HeadToHeadModel | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  rivalry: H2HRivalryStatus;
};

const UNKNOWN_RIVALRY: H2HRivalryStatus = { status: 'unknown' };

export function useHeadToHead(params: UseHeadToHeadParams): UseHeadToHeadResult {
  const { homeTeamId, awayTeamId, enabled = true } = params;
  const active = enabled && Boolean(homeTeamId && awayTeamId);

  const meetings = useHeadToHeadMeetingsQuery({ homeTeamId, awayTeamId, enabled: active });
  const baseline = useHeadToHeadBaselineQuery({ homeTeamId, awayTeamId, enabled: active });
  const rivalry = useHeadToHeadRivalryQuery({ homeTeamId, awayTeamId, enabled: active });

  const fixtureIds = useMemo(
    () => (meetings.data ?? []).map((meeting) => meeting.fixtureId),
    [meetings.data],
  );

  const goals = useHeadToHeadGoalsQuery({ fixtureIds, enabled: active });
  const continuity = useHeadToHeadContinuityQuery({
    fixtureIds,
    homeTeamId,
    awayTeamId,
    enabled: active,
  });

  const model = useMemo<HeadToHeadModel | null>(() => {
    if (!active || !meetings.data) return null;

    const goalsByFixture = goals.data;
    const continuityByFixture = continuity.data;

    return {
      orientation: { homeTeamId: Number(homeTeamId), awayTeamId: Number(awayTeamId) },
      meetings: meetings.data.map((meeting) => ({
        ...meeting,
        // Una sfida senza righe nella mappa gol è genuinamente 0-0 (e quindi coperta, senza
        // eventi da elencare) quando il risultato finale lo conferma; altrimenti mancano
        // davvero i dati e resta null, così "coperto" non si confonde con "senza gol".
        goals:
          goalsByFixture?.get(meeting.fixtureId) ??
          (meeting.scoreHome + meeting.scoreAway === 0 ? [] : null),
        continuity: continuityByFixture?.get(meeting.fixtureId) ?? null,
      })),
      homeBaseline: baseline.data?.home ?? [],
      awayBaseline: baseline.data?.away ?? [],
    };
  }, [active, awayTeamId, baseline.data, continuity.data, goals.data, homeTeamId, meetings.data]);

  const hasMeetings = (meetings.data?.length ?? 0) > 0;

  return {
    model,
    isLoading:
      meetings.isLoading ||
      baseline.isLoading ||
      (hasMeetings && (goals.isLoading || continuity.isLoading)),
    isError: meetings.isError || baseline.isError,
    error: (meetings.error ?? baseline.error) as Error | null,
    rivalry: rivalry.isError || !rivalry.data ? UNKNOWN_RIVALRY : rivalry.data,
  };
}
