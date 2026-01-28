// File: src/modules/match/completed/statistics/screens/MatchStatisticsTabScreen.tsx
// Descrizione: Screen sottile per la tab Statistiche.
// Responsabilità: Header i18n, guard flag, stato loading/error/empty/full.
// Utilizzo: Invocato dalla route di app/match/[id] con fixtureId.

// Import librerie di base
import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { getFlag, isMatchCompletedStatisticsEnabled } from '@/core/flags';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { StatsList } from '../components/StatsList';
import {
  MATCH_STATISTICS_TITLE_FALLBACK,
  MATCH_STATISTICS_TITLE_I18N_KEY,
} from '../constants/statDefinitions';
// Import hooks
import { useMatchStatistics } from '../hooks/useMatchStatistics';
import { registerMatchStatisticsI18n, ms } from '../i18n/register';

// Nome e ruolo: MatchStatisticsTabScreen — thin screen orchestratore della tab.
// Quando viene usata: route match completed; riceve fixtureId.
// Note tecniche: traccia analytics per opened/rendered/disabled.
export function MatchStatisticsTabScreen({ fixtureId }: { fixtureId: string | number }) {
  registerMatchStatisticsI18n();
  const renderedTrackedRef = useRef(false);
  const theme = useAppTheme();

  // Effetti (useEffect)
  useEffect(() => {
    track('Match.Completed.Statistics.Opened', { fixtureId });
  }, [fixtureId]);

  const isEnabled = isMatchCompletedStatisticsEnabled();
  // Stato e variabili locali
  const { error, isError, isLoading, refetch, stats } = useMatchStatistics(fixtureId, {
    enabled: isEnabled,
  });

  useEffect(() => {
    if (!isEnabled) {
      const flagPayload = {
        fixtureId,
        globalKill: Boolean(getFlag<boolean>('feature:kill_switch:global', false as boolean)),
        featureKill: Boolean(
          getFlag<boolean>('feature:match_completed_statistics:kill_switch', false as boolean),
        ),
        featureEnabled: Boolean(
          getFlag<boolean>('feature:match_completed_statistics:enabled', true as boolean),
        ),
      };
      track('Match.Completed.Statistics.Disabled', flagPayload);
      logger.info('Match.Completed.Statistics.Disabled', {
        ...flagPayload,
        reason: flagPayload.globalKill
          ? 'global-kill-switch'
          : flagPayload.featureKill
            ? 'feature-kill-switch'
            : 'flag-disabled',
      });
    }
  }, [fixtureId, isEnabled]);

  if (!isEnabled) {
    return <AppEmptyState title={ms('empty', 'Nessuna statistica disponibile')} />;
  }

  // Effetti (useEffect)
  useEffect(() => {
    if (!renderedTrackedRef.current && !isLoading && !isError && stats && stats.length > 0) {
      track('Match.Completed.Statistics.Rendered', { fixtureId, count: stats.length });
      renderedTrackedRef.current = true;
    }
  }, [isLoading, isError, stats, fixtureId]);

  useEffect(() => {
    if (isError) {
      const message = error instanceof Error ? error.message : String(error ?? 'unknown-error');
      track('Match.Completed.Statistics.Error', {
        fixtureId,
        message,
        dataLength: stats?.length ?? 0,
        hasData: Boolean(stats?.length),
      });
      logger.error('Match.Completed.Statistics.Error', {
        fixtureId,
        error: message,
      });
    }
  }, [error, fixtureId, isError, stats]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: theme.colors.transparent, flex: 1 },
        header: { padding: theme.spacing.lg },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.lg,
        },
      }),
    [theme],
  );

  // Render JSX
  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? new Error('match.statistics') : null}
      isEmpty={!stats || stats.length === 0}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={ms('error.generic', 'Si e verificato un errore')}
          onRetry={refetch}
          retryLabel={ms('retry', 'Riprova')}
          retryTestID="match-statistics-retry"
        />
      )}
      renderEmpty={() => <AppEmptyState title={ms('empty', 'Nessuna statistica disponibile')} />}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {ms(MATCH_STATISTICS_TITLE_I18N_KEY, MATCH_STATISTICS_TITLE_FALLBACK)}
          </Text>
        </View>

        <StatsList data={stats} />
      </View>
    </QueryState>
  );
}
