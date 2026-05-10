// File: src/modules/match/completed/statistics/screens/MatchStatisticsTabScreen.tsx
// Descrizione: Screen sottile per la tab Statistiche.
// Responsabilità: Header i18n, guard flag, stato loading/error/empty/full.
// Utilizzo: Invocato dalla route di app/match/[id] con fixtureId.

// Import librerie di base
import React, { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { getFlag, isMatchCompletedStatisticsEnabled } from '@/core/flags';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { LoadingState } from '../components/LoadingState';
import { StatsList } from '../components/StatsList';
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
  const { error, errorCode, isError, isLoading, refetch, stats, status } = useMatchStatistics(
    fixtureId,
    {
      enabled: isEnabled,
    },
  );
  const perfMetrics = useMemo(
    () => ({
      statisticsRowsCount: stats.length,
    }),
    [stats.length],
  );
  const perfStatus: MatchPerfStatus = !isEnabled
    ? 'disabled'
    : isError || status === 'error'
      ? 'error'
      : status === 'success' || status === 'empty'
        ? status
        : stats.length > 0
          ? 'success'
          : 'empty';
  useMatchPerfOpen({
    analyticsEvent: 'Match.Completed.Statistics.Perf.Open',
    loading: isEnabled ? isLoading : false,
    metrics: perfMetrics,
    resetKey: fixtureId,
    scope: 'match.completed.statistics',
    status: perfStatus,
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

  // Effetti (useEffect)
  useEffect(() => {
    if (!renderedTrackedRef.current && !isLoading && status === 'success' && stats.length > 0) {
      track('Match.Completed.Statistics.Rendered', { fixtureId, count: stats.length });
      renderedTrackedRef.current = true;
    }
  }, [fixtureId, isLoading, stats, status]);

  useEffect(() => {
    if (!isError || !error) {
      return;
    }

    track('Match.Completed.Statistics.Error', {
      fixtureId,
      code: errorCode ?? 'unknown',
      message: error.message,
      dataLength: stats.length,
      hasData: Boolean(stats.length),
    });
    logger.error('Match.Completed.Statistics.Error', {
      fixtureId,
      code: errorCode ?? 'unknown',
      error: error.message,
    });
  }, [error, errorCode, fixtureId, isError, stats]);

  const styles = useMemo(
    () =>
      ({
        container: { backgroundColor: theme.colors.transparent, flex: 1 },
        headerSpacer: { height: theme.spacing.xs },
      }) as const,
    [theme],
  );

  if (!isEnabled) {
    return (
      <AppEmptyState
        title={ms('empty', 'Nessuna statistica disponibile')}
        testID="screen.match.statistics.disabled"
      />
    );
  }

  // Render JSX
  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? error : null}
      isEmpty={status === 'empty'}
      renderLoading={() => (
        <View testID="screen.match.statistics.loading">
          <LoadingState />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={ms('error.generic', 'Si e verificato un errore')}
          onRetry={refetch}
          retryLabel={ms('retry', 'Riprova')}
          retryTestID="match-statistics-retry"
          testID="screen.match.statistics.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={ms('empty', 'Nessuna statistica disponibile')}
          testID="screen.match.statistics.empty"
        />
      )}
    >
      <View style={styles.container} testID="screen.match.statistics">
        <View style={styles.headerSpacer} />

        <StatsList data={stats} />
      </View>
    </QueryState>
  );
}
