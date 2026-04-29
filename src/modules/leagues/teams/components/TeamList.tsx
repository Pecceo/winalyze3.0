// File: src/modules/leagues/teams/components/TeamList.tsx
// Descrizione: Lista squadre e card elemento; delega la navigazione via prop onTeamPress.
// Responsabilità: Presentare loading/error/empty e la lista di team.
// Utilizzo: Usato da TeamsScreen con hook useTeams.

// Import librerie di base
import { useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { lt } from '../i18n/register';
import type { Team } from '../services/schemas';

import { LoadingState } from './LoadingState';
import { TeamsCarousel } from './TeamsCarousel';

// Import stili o tema
// (nessuno)

export type TeamListProps = {
  teams: Team[];
  loading: boolean;
  error: string | null;
  onTeamPress: (id: string) => void;
  onRefresh?: () => void; // opzionale: abilita pull-to-refresh
};

export function TeamList({ teams, loading, error, onTeamPress, onRefresh }: TeamListProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: { container: ViewStyle; emptyWrap: ViewStyle } = {
      container: {
        flex: 1,
        paddingBottom: theme.spacing['2xl'],
        paddingTop: theme.spacing.md,
      },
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
      isEmpty={!teams || teams.length === 0}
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
        <TeamsCarousel teams={teams} onTeamPress={onTeamPress} />
      </View>
    </QueryState>
  );
}

// Nota performance: nessuna memoization qui perché la lista è corta nel contesto attuale;
// se diventa lunga, considerare FlashList e React.memo con keyExtractor.

export { TeamList as DefaultTeamList };
