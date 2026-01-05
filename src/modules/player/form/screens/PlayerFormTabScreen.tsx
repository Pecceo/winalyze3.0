// File: src/modules/player/form/screens/PlayerFormTabScreen.tsx
// Scopo: Schermata "Forma" del giocatore. Thin screen: header + lista, orchestrata dal hook usePlayerForm.
// Note: Usa feature flag isPlayerFormEnabled. Log e analytics secondo convenzioni del repo.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerFormEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { LoadingState } from '../components/LoadingState';
import { MatchesList } from '../components/MatchesList';
import { colors } from '../constants/ui';
import { usePlayerForm } from '../hooks/usePlayerForm';
import { pf, registerPlayerFormI18n } from '../i18n/register';

interface Props {
  playerId: string;
  teamId?: string | number | null | undefined;
}

export function PlayerFormTabScreen({ playerId, teamId }: Props) {
  registerPlayerFormI18n();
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

  // UX: filtriamo alle ultime 8 settimane per messaggi più utili quando non ci sono match recenti.
  const { data, isLoading, isError, error } = usePlayerForm({
    playerId,
    teamId,
    filterRecentWeeks: 8,
  });

  useEffect(() => {
    if (data) track('Player.Form.Rendered', { count: data.length });
  }, [data]);

  const matches = data ?? [];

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
            title={pf('emptyRecent', 'Nessuna partita recente trovata')}
            subtitle={pf(
              'emptyRecentSuggestion',
              'Suggerimento: prova a selezionare un’altra squadra o aumenta l’intervallo.',
            )}
          />
        );
      }}
    >
      <View style={styles.container}>
        <Text style={styles.headerText}>
          {pf('matchesHeader', `Tutte le Partite (${matches.length})`, { count: matches.length })}
        </Text>
        <MatchesList matches={matches} />
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.bg, flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  headerText: { color: colors.text, fontWeight: '600', marginBottom: 8 },
});
