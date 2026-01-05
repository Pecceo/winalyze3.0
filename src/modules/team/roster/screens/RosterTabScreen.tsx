// File: src/modules/team/roster/screens/RosterTabScreen.tsx
// Descrizione: Schermo thin per la tab "Rosa" del team: delega a hook e componenti del modulo.
// Responsabilità: Validare props, orchestrare header/filtri e lista.
// Utilizzo: <RosterTabScreen teamId={id} header={<CustomHeader />} />

// Import librerie di base
import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isTeamRosterEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { FiltersChips } from '../components/FiltersChips';
import { LoadingState } from '../components/LoadingState';
import { RosterCard } from '../components/RosterCard';
import { RosterList } from '../components/RosterList';
import { rosterTokens as tokens } from '../constants/ui';
import { useRoster } from '../hooks/useRoster';
import { registerTeamRosterI18n, tr } from '../i18n/register';
import { getRoster } from '../services/getRoster';
import { rosterKeys } from '../services/queryKeys';

type Props = { teamId: string; teamData?: unknown; header?: React.ReactElement | null };

// Nome e ruolo: RosterTabScreen — orchestratore thin della tab roster.
// Quando viene usata: nella route tab del team.
// Note tecniche: controlla flag feature e renderizza stati (loading/error/empty/data).
export function RosterTabScreen({ teamId, header }: Props) {
  registerTeamRosterI18n();
  const enabled = isTeamRosterEnabled();
  const queryClient = useQueryClient();

  // Effetti
  useEffect(() => {
    if (!enabled) track('Team.Roster.Disabled');
  }, [enabled]);

  const { data, rawData, coach, isLoading, isError, roleFilter, setRole, refetch } =
    useRoster(teamId);
  // Prefetch on focus of the tab (Option 2)
  useFocusEffect(
    useCallback(() => {
      if (!enabled || !teamId) return;
      queryClient.prefetchQuery({
        queryKey: rosterKeys.list(teamId),
        queryFn: (ctx: { signal?: AbortSignal }) => getRoster(teamId, ctx.signal),
        staleTime: 5 * 60 * 1000,
      });
    }, [enabled, teamId, queryClient]),
  );

  if (!enabled) {
    return (
      <View style={styles.root}>
        <SafeAreaView>
          <View style={styles.container}>
            <AppEmptyState title={tr('empty', 'Nessun giocatore disponibile')} />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const showGrouped = roleFilter === 'ALL';
  const hasCoach = !!coach;
  const hasPlayers = (data?.length ?? 0) > 0;
  const noResults =
    !isLoading && !isError && (rawData?.length ?? 0) > 0 && !hasPlayers && !hasCoach;
  const isEmpty = noResults || (!hasPlayers && !hasCoach);

  const listHeader =
    header || coach ? (
      <View style={styles.listHeader}>
        {header ?? null}
        {coach ? <RosterCard player={coach} pressable={false} /> : null}
      </View>
    ) : undefined;

  // Render JSX
  return (
    <View style={styles.root}>
      <SafeAreaView>
        <View style={styles.container}>
          <FiltersChips value={roleFilter} onChange={setRole} />
          <QueryState
            isLoading={isLoading}
            error={isError ? new Error('roster.load') : null}
            isEmpty={isEmpty}
            renderLoading={() => <LoadingState />}
            renderError={() => (
              <AppErrorState
                title={tr('error.generic', 'Si è verificato un errore')}
                onRetry={refetch}
                retryLabel={tr('retry', 'Riprova')}
              />
            )}
            renderEmpty={() => (
              <AppEmptyState title={tr('empty', 'Nessun giocatore disponibile')} />
            )}
          >
            <RosterList data={data ?? []} grouped={showGrouped} header={listHeader} />
          </QueryState>
        </View>
      </SafeAreaView>
    </View>
  );
}

// Stili
const styles = StyleSheet.create({
  container: { padding: tokens.spacing.lg },
  listHeader: {},
  root: { backgroundColor: tokens.colors.bg, flex: 1 },
});
