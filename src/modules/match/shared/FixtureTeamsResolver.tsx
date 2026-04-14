import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { z } from 'zod';

import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import { AppErrorState } from '@/shared/ui/states';

const IdentifierSchema = z.union([z.string().min(1), z.number().finite()]);

const TeamSchema = z.object({
  id: IdentifierSchema,
  name: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
});

const FixtureTeamsSchema = z.object({
  id: IdentifierSchema,
  home_team_id: IdentifierSchema,
  away_team_id: IdentifierSchema,
  home_team: TeamSchema.nullable(),
  away_team: TeamSchema.nullable(),
});

export type ResolvedFixtureTeams = {
  fixtureId: string;
  homeTeam: {
    id: string;
    name?: string | null;
    logo?: string | null;
  };
  awayTeam: {
    id: string;
    name?: string | null;
    logo?: string | null;
  };
};

export type ResolveFixtureTeamsErrorCode =
  | 'INVALID_FIXTURE_ID'
  | 'SUPABASE_UNAVAILABLE'
  | 'FIXTURE_NOT_FOUND'
  | 'INVALID_FIXTURE_TEAMS';

export class ResolveFixtureTeamsError extends Error {
  constructor(
    public readonly code: ResolveFixtureTeamsErrorCode,
    message = code,
  ) {
    super(message);
    this.name = 'ResolveFixtureTeamsError';
  }
}

const asAbortable = <T,>(query: T, signal?: AbortSignal): T =>
  signal && typeof query === 'object' && query !== null && 'abortSignal' in query
    ? (
        query as T & {
          abortSignal: (abortSignal: AbortSignal) => T;
        }
      ).abortSignal(signal)
    : query;

const isAbortError = (error: unknown) => error instanceof Error && error.name === 'AbortError';

const normalizeId = (value: string | number) => String(value);

export async function resolveFixtureTeams(
  fixtureId: string | number,
  signal?: AbortSignal,
): Promise<ResolvedFixtureTeams> {
  const fixtureIdNum = Number(fixtureId);

  if (!Number.isFinite(fixtureIdNum)) {
    throw new ResolveFixtureTeamsError('INVALID_FIXTURE_ID');
  }

  if (!supabase) {
    throw new ResolveFixtureTeamsError('SUPABASE_UNAVAILABLE');
  }

  const query = asAbortable(
    supabase
      .from('fixtures')
      .select(
        `
          id,
          home_team_id,
          away_team_id,
          home_team:teams!home_team_id(id, name, logo),
          away_team:teams!away_team_id(id, name, logo)
        `,
      )
      .eq('id', fixtureIdNum),
    signal,
  );

  const { data, error } = await query.maybeSingle();

  if (error || !data) {
    throw new ResolveFixtureTeamsError('FIXTURE_NOT_FOUND');
  }

  const parsed = FixtureTeamsSchema.safeParse(data);

  if (!parsed.success) {
    throw new ResolveFixtureTeamsError('INVALID_FIXTURE_TEAMS');
  }

  const fixture = parsed.data;

  if (
    !fixture.home_team ||
    !fixture.away_team ||
    normalizeId(fixture.home_team_id) !== normalizeId(fixture.home_team.id) ||
    normalizeId(fixture.away_team_id) !== normalizeId(fixture.away_team.id) ||
    normalizeId(fixture.home_team_id) === normalizeId(fixture.away_team_id)
  ) {
    throw new ResolveFixtureTeamsError('INVALID_FIXTURE_TEAMS');
  }

  return {
    fixtureId: normalizeId(fixture.id),
    homeTeam: {
      id: normalizeId(fixture.home_team.id),
      name: fixture.home_team.name ?? null,
      logo: fixture.home_team.logo ?? null,
    },
    awayTeam: {
      id: normalizeId(fixture.away_team.id),
      name: fixture.away_team.name ?? null,
      logo: fixture.away_team.logo ?? null,
    },
  };
}

type FixtureTeamsResolverState = {
  data: ResolvedFixtureTeams | null;
  error: Error | null;
  isError: boolean;
  isLoading: boolean;
};

export function useFixtureTeamsResolver(fixtureId: string) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<FixtureTeamsResolverState>({
    data: null,
    error: null,
    isError: false,
    isLoading: true,
  });

  useEffect(() => {
    let active = true;
    const abortController = new AbortController();

    setState({
      data: null,
      error: null,
      isError: false,
      isLoading: true,
    });

    void (async () => {
      try {
        const data = await resolveFixtureTeams(fixtureId, abortController.signal);
        if (!active) return;
        setState({
          data,
          error: null,
          isError: false,
          isLoading: false,
        });
      } catch (error) {
        if (!active || isAbortError(error)) return;
        setState({
          data: null,
          error: error instanceof Error ? error : new Error('fixture-teams-resolver'),
          isError: true,
          isLoading: false,
        });
      }
    })();

    return () => {
      active = false;
      abortController.abort();
    };
  }, [fixtureId, reloadKey]);

  const refetch = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  return {
    ...state,
    refetch,
  };
}

export function FixtureTeamsResolver({
  fixtureId,
  children,
}: {
  fixtureId: string;
  children: (teams: ResolvedFixtureTeams) => React.ReactNode;
}) {
  const theme = useAppTheme();
  const centerStyle = useMemo(
    () => ({ alignItems: 'center', flex: 1, justifyContent: 'center' }) as const,
    [],
  );
  const loadingTextStyle = useMemo(
    () =>
      ({
        color: theme.colors.textPrimary,
        marginTop: theme.spacing.sm,
        textAlign: 'center',
      }) as const,
    [theme],
  );
  const rootStyle = useMemo(
    () =>
      ({
        backgroundColor: theme.colors.background,
        flex: 1,
      }) as const,
    [theme],
  );
  const { data, isLoading, isError, refetch } = useFixtureTeamsResolver(fixtureId);

  if (isLoading) {
    return (
      <View style={rootStyle}>
        <View style={centerStyle}>
          <ActivityIndicator color={theme.colors.accent} size="large" />
          <Text style={loadingTextStyle}>Caricamento squadre partita...</Text>
        </View>
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={rootStyle}>
        <View style={centerStyle}>
          <AppErrorState
            title="Impossibile risolvere le squadre della partita"
            subtitle="Questa schermata richiede i team reali della fixture."
            onRetry={refetch}
          />
        </View>
      </View>
    );
  }

  return <>{children(data)}</>;
}
