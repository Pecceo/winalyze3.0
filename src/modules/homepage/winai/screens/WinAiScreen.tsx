/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { startTransition, useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppBackground } from '@/modules/homepage/shared/components/AppBackground';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import {
  BankrollInsightsPanel,
  SchedinaPanel,
  ValuebetList,
  WinAiScanStage,
  WinAiWorkspaceTabs,
  type WinAiWorkspaceTab,
} from '../components';
import {
  useWinAiBankrollBetsPage,
  useWinAiDashboardMetrics,
  useWinAiSearchExperience,
  useWinAiSchedinaPage,
  useWinAiValuebetsPage,
} from '../hooks';
import { hw, registerHomepageWinAiI18n } from '../i18n/register';
import { consumeWinAiValuebetsReturn } from '../services/navigationState';
import type { WinAiDashboardMetrics } from '../services/schemas';

const SAFE_AREA_STYLE = { flex: 1 } as const;
const VALUEBETS_RETURN_KEY = 'winai-valuebets';

type WinAiRouteParams = {
  returnTo?: string | string[];
  view?: string | string[];
};

function readParam(value?: string | string[]): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function WinAiScreen(): React.ReactElement {
  registerHomepageWinAiI18n();
  const theme = useAppTheme();
  const params = useLocalSearchParams<WinAiRouteParams>();
  const hasValuebetsRouteIntent =
    readParam(params.view) === 'valuebets' || readParam(params.returnTo) === VALUEBETS_RETURN_KEY;
  const [shouldRestoreOnMount] = useState(
    () => hasValuebetsRouteIntent || consumeWinAiValuebetsReturn(),
  );
  const [activeTab, setActiveTab] = useState<WinAiWorkspaceTab>('valuebets');
  const [resolvedMetrics, setResolvedMetrics] = useState<WinAiDashboardMetrics | null>(null);
  const focusRestoreAppliedRef = useRef(false);
  const restoreFetchStartedRef = useRef(false);

  const dashboard = useWinAiDashboardMetrics();
  const valuebets = useWinAiValuebetsPage();
  const bankrollBets = useWinAiBankrollBetsPage();
  const schedina = useWinAiSchedinaPage();

  const runSearch = useCallback(async () => {
    const [pageResult, metricsResult, bankrollResult] = await Promise.allSettled([
      valuebets.runSearch(),
      dashboard.runSearch(),
      bankrollBets.runSearch(),
      schedina.runSearch(),
    ]);

    if (pageResult.status === 'rejected') {
      throw pageResult.reason;
    }

    if (metricsResult.status === 'fulfilled' && metricsResult.value) {
      setResolvedMetrics(metricsResult.value);
      return metricsResult.value;
    }

    if (bankrollResult.status === 'fulfilled') {
      const fallback = dashboard.applyFallbackFromRows(bankrollResult.value.items);
      setResolvedMetrics(fallback);
      return fallback;
    }

    setResolvedMetrics(null);
    return null;
  }, [bankrollBets, dashboard, schedina, valuebets]);

  const search = useWinAiSearchExperience({
    initialPhase: shouldRestoreOnMount ? 'ready' : 'idle',
    onSearch: runSearch,
  });

  const restoreValuebets = useCallback(() => {
    startTransition(() => setActiveTab('valuebets'));
    search.restoreReady();

    if (!restoreFetchStartedRef.current && !valuebets.hasSearched) {
      restoreFetchStartedRef.current = true;
      void runSearch();
    }
  }, [runSearch, search.restoreReady, valuebets.hasSearched]);

  useFocusEffect(
    useCallback(() => {
      const hasReturnFlag = consumeWinAiValuebetsReturn();
      const shouldRestore = shouldRestoreOnMount || hasValuebetsRouteIntent || hasReturnFlag;

      if (shouldRestore && (hasReturnFlag || !focusRestoreAppliedRef.current)) {
        focusRestoreAppliedRef.current = true;
        restoreValuebets();
      }
      return undefined;
    }, [hasValuebetsRouteIntent, restoreValuebets, shouldRestoreOnMount]),
  );
  const metrics = useMemo(() => {
    if (resolvedMetrics) return resolvedMetrics;
    if (dashboard.data) return dashboard.data;
    if (bankrollBets.items.length > 0) {
      return dashboard.applyFallbackFromRows(bankrollBets.items);
    }
    return null;
  }, [bankrollBets.items, dashboard, resolvedMetrics]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          gap: theme.spacing.lg,
          paddingBottom: theme.spacing['9xl'] + theme.spacing['8xl'],
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg,
        },
        header: {
          marginBottom: theme.spacing.sm,
        },
      }),
    [theme],
  );

  return (
    <AppBackground>
      <SafeAreaView edges={['top']} style={SAFE_AREA_STYLE} testID="screen.home.winai">
        <ScrollView contentContainerStyle={styles.content} testID="winai-scroll">
          <View style={styles.header}>
            <AppText variant="sectionTitle">WinAI</AppText>
          </View>

          {search.phase === 'idle' || search.phase === 'searching' || search.phase === 'reveal' ? (
            <WinAiScanStage
              phase={search.phase}
              progress={search.progress}
              searchVersion={search.searchVersion}
              resultCount={valuebets.items.length}
              onLaunch={search.startSearch}
              onReveal={search.confirmReveal}
            />
          ) : null}

          {search.phase === 'error' ? (
            <AppErrorState
              title={hw('error.title', 'Scansione interrotta')}
              subtitle={
                search.errorMessage ??
                hw('error.subtitle', 'Non siamo riusciti a completare il flusso WinAI. Riprova.')
              }
              onRetry={search.startSearch}
            />
          ) : null}

          {search.phase === 'ready' ? (
            <>
              <WinAiWorkspaceTabs
                activeTab={activeTab}
                onChange={(next) => {
                  startTransition(() => setActiveTab(next));
                }}
              />

              {activeTab === 'valuebets' ? (
                <ValuebetList
                  items={valuebets.items}
                  onLoadMore={() => {
                    void valuebets.loadMore();
                  }}
                  canLoadMore={Boolean(valuebets.nextCursor)}
                  loadingMore={valuebets.loadingMore}
                />
              ) : null}

              {activeTab === 'bankroll' ? (
                metrics ? (
                  <BankrollInsightsPanel
                    bets={bankrollBets.items}
                    canLoadMore={Boolean(bankrollBets.nextCursor)}
                    flatSeries={metrics.flatSeries}
                    flatSummary={metrics.flatSummary}
                    historyError={bankrollBets.error?.message ?? null}
                    kellySeries={metrics.kellySeries}
                    kellySummary={metrics.kellySummary}
                    loadingMore={bankrollBets.loadingMore}
                    onLoadMore={() => {
                      void bankrollBets.loadMore();
                    }}
                  />
                ) : (
                  <AppEmptyState
                    title={hw('bankroll.empty.title', 'Bankroll non disponibile')}
                    subtitle={hw(
                      'bankroll.empty.subtitle',
                      'Non abbiamo ancora abbastanza dati per costruire questa sezione.',
                    )}
                  />
                )
              ) : null}

              {activeTab === 'schedina' ? (
                <SchedinaPanel
                  candidatesCount={schedina.candidatesCount}
                  errorMessage={schedina.error?.message ?? null}
                  loading={schedina.loading}
                  tickets={schedina.tickets}
                />
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}
