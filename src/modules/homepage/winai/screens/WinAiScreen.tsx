/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppBackground } from '@/modules/homepage/shared/components/AppBackground';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import {
  BankrollSummaryPanel,
  CalibrationRunChart,
  SearchLaunchPanel,
  SearchSequence,
  StrategyToggle,
  ValuebetList,
} from '../components';
import {
  useWinAiDashboardMetrics,
  useWinAiSearchExperience,
  useWinAiValuebetsPage,
} from '../hooks';
import { hw, registerHomepageWinAiI18n } from '../i18n/register';
import type { WinAiBettingStrategy, WinAiDashboardMetrics } from '../services/schemas';

const SAFE_AREA_STYLE = { flex: 1 } as const;

export function WinAiScreen(): React.ReactElement {
  registerHomepageWinAiI18n();
  const theme = useAppTheme();
  const [strategy, setStrategy] = useState<WinAiBettingStrategy>('macchiavelli');
  const [resolvedMetrics, setResolvedMetrics] = useState<WinAiDashboardMetrics | null>(null);

  const dashboard = useWinAiDashboardMetrics();
  const valuebets = useWinAiValuebetsPage();

  const runSearch = useCallback(async () => {
    const [pageResult, metricsResult] = await Promise.allSettled([
      valuebets.runSearch(),
      dashboard.runSearch(),
    ]);

    if (pageResult.status === 'rejected') {
      throw pageResult.reason;
    }

    if (metricsResult.status === 'fulfilled' && metricsResult.value) {
      setResolvedMetrics(metricsResult.value);
      return metricsResult.value;
    }

    const fallback = dashboard.applyFallbackFromRows(pageResult.value.items);
    setResolvedMetrics(fallback);
    return fallback;
  }, [dashboard, valuebets]);

  const search = useWinAiSearchExperience({ onSearch: runSearch });

  const metrics = resolvedMetrics ?? dashboard.data;
  const selectedSummary =
    strategy === 'macchiavelli' ? (metrics?.flatSummary ?? null) : (metrics?.kellySummary ?? null);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          paddingBottom: theme.spacing['9xl'],
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg,
        },
        header: {
          marginBottom: theme.spacing.lg,
        },
        stack: {
          gap: theme.spacing.lg,
        },
      }),
    [theme],
  );

  return (
    <AppBackground>
      <SafeAreaView edges={['top']} style={SAFE_AREA_STYLE}>
        <ScrollView contentContainerStyle={styles.content} testID="winai-scroll">
          <View style={styles.header}>
            <AppText variant="sectionTitle">WinAI</AppText>
          </View>

          {search.phase === 'idle' ? (
            <SearchLaunchPanel onPress={search.startSearch} estimatedRuns={4} />
          ) : null}

          {search.phase === 'searching' ? (
            <SearchSequence progress={search.progress} stageId={search.currentStageId} />
          ) : null}

          {search.phase === 'error' ? (
            <AppErrorState
              title={hw('error.title', 'Scansione interrotta')}
              subtitle={
                search.errorMessage ??
                hw(
                  'error.subtitle',
                  'Non siamo riusciti a completare il flusso WinAI. Riprova con una nuova ricerca.',
                )
              }
              onRetry={search.startSearch}
            />
          ) : null}

          {search.phase === 'ready' ? (
            valuebets.totalMatching === 0 ? (
              <AppEmptyState
                title={hw('empty.title', 'Nessuna valuebet trovata')}
                subtitle={hw(
                  'empty.subtitle',
                  'Il database non ha restituito valuebet utili per questa sessione.',
                )}
              />
            ) : (
              <View style={styles.stack}>
                <View>
                  <AppText variant="header">
                    {hw('workspace.title', 'Valuebet individuate')}
                  </AppText>
                  <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.sm }}>
                    {hw(
                      'workspace.subtitle',
                      'Dashboard bankroll, winrate per run e lista completa delle emissioni utili.',
                    )}
                  </AppText>
                </View>

                <StrategyToggle value={strategy} onChange={setStrategy} />

                {selectedSummary ? <BankrollSummaryPanel summary={selectedSummary} /> : null}
                {metrics ? <CalibrationRunChart runs={metrics.calibrationRuns} /> : null}

                <ValuebetList
                  items={valuebets.items}
                  totalMatching={valuebets.totalMatching}
                  outcomeFilter={valuebets.outcomeFilter}
                  onFilterChange={valuebets.setOutcomeFilter}
                  onLoadMore={() => {
                    void valuebets.loadMore();
                  }}
                  canLoadMore={Boolean(valuebets.nextCursor)}
                  loadingMore={valuebets.loadingMore}
                />
              </View>
            )
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}
