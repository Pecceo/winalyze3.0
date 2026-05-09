// File: src/modules/player/form/screens/PlayerFormTabScreen.tsx
// Scopo: Schermata "Forma" del giocatore, con lista partite stile team-matches e modal stats.

import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerFormEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import { usePlayerPerfOpen } from '@/modules/player/performance/usePlayerPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { MatchesList } from '../components/MatchesList';
import { PlayerMatchStatsModal } from '../components/PlayerMatchStatsModal';
import { usePlayerForm } from '../hooks/usePlayerForm';
import { usePlayerMatchStats } from '../hooks/usePlayerMatchStats';
import { pf, registerPlayerFormI18n } from '../i18n/register';
import type { TPlayerFormMatch } from '../services/schemas';

interface Props {
  playerId: string;
  teamId?: string | number | null | undefined;
  competitionScope?: PlayerCompetitionScope | undefined;
}

export function PlayerFormTabScreen({ playerId, teamId, competitionScope }: Props) {
  registerPlayerFormI18n();
  const theme = useAppTheme();
  const [selectedMatch, setSelectedMatch] = useState<TPlayerFormMatch | null>(null);

  useEffect(() => {
    track('Player.Form.Opened', {
      playerId,
      teamId: teamId ?? null,
      scope: competitionScope?.cacheKey ?? 'all:none',
    });
  }, [competitionScope?.cacheKey, playerId, teamId]);

  if (!isPlayerFormEnabled()) {
    track('Player.Form.Disabled', { playerId, teamId: teamId ?? null });
    return (
      <AppEmptyState
        title={pf('disabled', 'Funzione non disponibile al momento')}
        subtitle={pf(
          'disabledSuggestion',
          'Stiamo lavorando per abilitarla presto. Consulta le FAQ o riprova più tardi.',
        )}
        testID="screen.player.form.disabled"
      />
    );
  }

  const hasTeam = teamId !== null && teamId !== undefined && teamId !== '';

  const { data, isLoading, isError, error } = usePlayerForm({
    playerId,
    teamId,
    competitionScope,
  });

  useEffect(() => {
    if (data) track('Player.Form.Rendered', { count: data.length });
  }, [data]);

  const matches = data ?? [];
  const formPerf = useMemo(() => {
    const status = !hasTeam
      ? 'empty'
      : isError
        ? 'error'
        : matches.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        formRowsCount: matches.length,
        hasTeam,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
      },
      status,
    } as const;
  }, [competitionScope?.cacheKey, hasTeam, isError, matches.length]);

  usePlayerPerfOpen({
    analyticsEvent: 'Player.Form.Perf.Open',
    loading: hasTeam ? isLoading : false,
    metrics: formPerf.metrics,
    scope: 'player.form',
    status: formPerf.status,
  });

  const statsQuery = usePlayerMatchStats({
    fixtureId: selectedMatch?.id ?? null,
    playerId,
    enabled: Boolean(selectedMatch),
  });

  const styles = useMemo(
    () => ({
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
    }),
    [theme],
  );

  if (!hasTeam) {
    return (
      <AppEmptyState
        title={pf('missingTeam', 'Squadra non disponibile')}
        subtitle={pf(
          'missingTeamSuggestion',
          'Assicurati che il giocatore abbia una squadra associata.',
        )}
        testID="screen.player.form.missingTeam"
      />
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? error : null}
      isEmpty={matches.length === 0}
      renderLoading={() => (
        <View testID="screen.player.form.loading">
          <LoadingState message={pf('loading', 'Caricamento forma...')} />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={pf('errorGeneric', 'Impossibile caricare la forma del giocatore')}
          subtitle={error?.message}
          debugMessage={error?.message}
          testID="screen.player.form.error"
        />
      )}
      renderEmpty={() => {
        track('Player.Form.Fetch.Empty', { playerId, teamId: teamId ?? null });
        return (
          <AppEmptyState
            title={pf('emptyRecent', 'Nessuna partita trovata')}
            subtitle={pf(
              'emptyRecentSuggestion',
              'Suggerimento: prova a selezionare un’altra squadra o riprova più tardi.',
            )}
            testID="screen.player.form.empty"
          />
        );
      }}
    >
      <View style={styles.container} testID="screen.player.form">
        <MatchesList
          matches={matches}
          teamId={teamId as string | number}
          onMatchPress={(match) => setSelectedMatch(match)}
        />
        <PlayerMatchStatsModal
          open={Boolean(selectedMatch)}
          match={selectedMatch}
          loading={statsQuery.isLoading}
          error={statsQuery.isError ? (statsQuery.error?.message ?? null) : null}
          data={statsQuery.data}
          onClose={() => setSelectedMatch(null)}
        />
      </View>
    </QueryState>
  );
}
