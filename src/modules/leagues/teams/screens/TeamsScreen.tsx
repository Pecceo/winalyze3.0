// File: src/modules/leagues/teams/screens/TeamsScreen.tsx
// Descrizione: Schermata orchestratrice per la tab "Squadre" del dominio leagues.
// Responsabilità: Gestire flags, analytics, i18n e delegare a TeamList.
// Utilizzo: Invocata dalla route app/league/[id].tsx quando la tab "squadre" è attiva.

// Import librerie di base
import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isLeaguesTeamsEnabled } from '@/core/flags';
import { Text, useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';

// Import componenti/moduli interni
import { TeamList } from '../components/TeamList';
import { useTeamsDirectory } from '../hooks/useTeamsDirectory';
import { registerTeamsI18n, lt } from '../i18n/register';
import { validScopeId } from '../services/directoryStandings';

export type TeamsScreenProps = {
  leagueId: string;
  seasonId?: string | number | null;
  seasonLoading?: boolean;
};

export function TeamsScreen({
  leagueId,
  seasonId = null,
  seasonLoading = false,
}: TeamsScreenProps) {
  registerTeamsI18n();
  const router = useRouter();
  const theme = useAppTheme();
  const {
    rows,
    sort,
    hasStandings,
    loading,
    errorMessage,
    refresh,
    standingsLoading,
    standingsError,
    ambiguousStandings,
    refreshStandings,
  } = useTeamsDirectory(leagueId, seasonId);
  const enabled = isLeaguesTeamsEnabled();
  const styles = useMemo(() => {
    const next: { disabledText: TextStyle; disabledWrap: ViewStyle; screen: ViewStyle } = {
      disabledText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
      disabledWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        padding: theme.spacing.lg,
      },
      screen: { flex: 1 },
    };

    return next;
  }, [theme]);

  // Effetti (useEffect)
  useEffect(() => {
    track('Leagues.Teams.Opened', { leagueId, seasonId });
  }, [leagueId, seasonId]);

  const teamsPerf = useMemo(() => {
    const status = !enabled
      ? 'disabled'
      : errorMessage
        ? 'error'
        : rows.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        teamsCount: rows.length,
        hasStandings,
        sort,
      },
      status,
    } as const;
  }, [enabled, errorMessage, hasStandings, rows.length, sort]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Teams.Perf.Open',
    loading: enabled ? loading : false,
    metrics: teamsPerf.metrics,
    scope: 'leagues.teams',
    status: teamsPerf.status,
  });

  if (!enabled) {
    return (
      <View style={styles.disabledWrap} testID="screen.league.teams.disabled">
        <Text style={styles.disabledText}>
          {lt('disabled', 'Funzione temporaneamente disabilitata')}
        </Text>
      </View>
    );
  }

  if (
    !validScopeId(leagueId) ||
    (seasonId !== null && seasonId !== undefined && !validScopeId(seasonId))
  ) {
    return (
      <View style={styles.disabledWrap} testID="screen.league.teams.invalidScope">
        <Text style={styles.disabledText}>
          {lt('invalidScope', 'Contesto di lega e stagione non valido.')}
        </Text>
      </View>
    );
  }

  return (
    <View testID="screen.league.teams" style={styles.screen}>
      <TeamList
        rows={rows}
        loading={loading || seasonLoading || !seasonId}
        error={errorMessage ? lt('loadError', 'Impossibile caricare le squadre. Riprova.') : null}
        standingsLoading={standingsLoading}
        standingsError={Boolean(standingsError)}
        ambiguousStandings={ambiguousStandings}
        onStandingsRetry={() => {
          void refreshStandings();
        }}
        onRefresh={() => {
          // Richiamato dal retry dello stato di errore
          track('Leagues.Teams.Refresh', { leagueId, seasonId });
          refresh();
        }}
        onTeamPress={(id) => {
          track('Leagues.Teams.Navigate.Team', { leagueId, seasonId, teamId: id });
          if (seasonId)
            router.push({
              pathname: '/team/[id]',
              params: { id, leagueId, seasonId: String(seasonId) },
            });
        }}
      />
    </View>
  );
}

export { TeamsScreen as DefaultTeamsScreen };
