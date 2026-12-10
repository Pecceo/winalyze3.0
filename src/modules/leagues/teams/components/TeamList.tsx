// File: src/modules/leagues/teams/components/TeamList.tsx
// Descrizione: Contenitore della tab Squadre: stati loading/error/empty + vetrina (TeamsCarousel).
// Responsabilità: Presentare gli stati e delegare la vetrina; navigazione via onTeamPress.
// Utilizzo: Usato da TeamsScreen con le righe di useTeamsDirectory.

import { useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';
import { lt } from '../i18n/register';

import { LoadingState } from './LoadingState';
import { TeamsDirectory } from './TeamsDirectory';

export type TeamListProps = {
  rows: TeamDirectoryRow[];
  loading: boolean;
  error: string | null;
  onTeamPress: (id: string) => void;
  onRefresh?: () => void;
  onStandingsRetry?: () => void;
  standingsLoading?: boolean;
  standingsError?: boolean;
  ambiguousStandings?: boolean;
};

export function TeamList({
  rows,
  loading,
  error,
  onTeamPress,
  onRefresh,
  onStandingsRetry,
  standingsLoading,
  standingsError,
  ambiguousStandings,
}: TeamListProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: { container: ViewStyle; emptyWrap: ViewStyle } = {
      container: { flex: 1, paddingTop: theme.spacing.md },
      emptyWrap: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.lg,
      },
    };

    return next;
  }, [theme]);

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={!rows || rows.length === 0}
      renderLoading={() => (
        <View testID="screen.league.teams.loading">
          <LoadingState />
        </View>
      )}
      renderError={(err) => (
        <AppErrorState
          title={typeof err === 'string' ? err : (error ?? '')}
          onRetry={onRefresh}
          retryLabel={lt('retry', 'Riprova')}
          debugMessage={typeof err === 'string' ? err : undefined}
          testID="screen.league.teams.error"
          retryTestID="teams.error.retry"
        />
      )}
      renderEmpty={() => (
        <View style={styles.emptyWrap} testID="screen.league.teams.empty">
          <AppEmptyState title={lt('empty', 'Nessuna squadra trovata')} />
        </View>
      )}
    >
      <View style={styles.container} testID="teams.list">
        <TeamsDirectory
          rows={rows}
          onTeamPress={onTeamPress}
          standingsLoading={standingsLoading}
          standingsError={standingsError}
          ambiguous={ambiguousStandings}
          onRetry={onStandingsRetry ?? onRefresh}
        />
      </View>
    </QueryState>
  );
}

export { TeamList as DefaultTeamList };
