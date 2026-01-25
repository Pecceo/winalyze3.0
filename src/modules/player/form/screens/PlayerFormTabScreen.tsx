// File: src/modules/player/form/screens/PlayerFormTabScreen.tsx
// Scopo: Schermata "Forma" del giocatore, con lista partite stile team-matches e modal stats.

import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerFormEnabled } from '@/core/flags';
import { Text, useAppTheme } from '@/core/theme';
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
}

export function PlayerFormTabScreen({ playerId, teamId }: Props) {
  registerPlayerFormI18n();
  const theme = useAppTheme();
  const [selectedMatch, setSelectedMatch] = useState<TPlayerFormMatch | null>(null);

  useEffect(() => {
    track('Player.Form.Opened', { playerId, teamId: teamId ?? null });
  }, [playerId, teamId]);

  if (!isPlayerFormEnabled()) {
    track('Player.Form.Disabled', { playerId, teamId: teamId ?? null });
    return (
      <AppEmptyState
        title={pf('disabled', 'Funzione non disponibile al momento')}
        subtitle={pf(
          'disabledSuggestion',
          'Stiamo lavorando per abilitarla presto. Consulta le FAQ o riprova più tardi.',
        )}
      />
    );
  }

  const hasTeam = teamId !== null && teamId !== undefined && teamId !== '';

  const { data, isLoading, isError, error } = usePlayerForm({
    playerId,
    teamId,
  });

  useEffect(() => {
    if (data) track('Player.Form.Rendered', { count: data.length });
  }, [data]);

  const matches = data ?? [];

  const statsQuery = usePlayerMatchStats({
    fixtureId: selectedMatch?.id ?? null,
    playerId,
    enabled: Boolean(selectedMatch),
  });

  const styles = useMemo(
    () => ({
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
      header: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginLeft: theme.spacing.lg,
        marginTop: theme.spacing.md,
      },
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
      />
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? error : null}
      isEmpty={matches.length === 0}
      renderLoading={() => <LoadingState message={pf('loading', 'Caricamento forma...')} />}
      renderError={() => (
        <AppErrorState
          title={pf('errorGeneric', 'Impossibile caricare la forma del giocatore')}
          subtitle={error?.message}
          debugMessage={error?.message}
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
          />
        );
      }}
    >
      <View style={styles.container}>
        <Text style={styles.header}>
          {pf('matchesHeader', `Tutte le Partite (${matches.length})`, { count: matches.length })}
        </Text>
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
