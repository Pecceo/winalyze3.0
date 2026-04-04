// File: src/modules/leagues/statistics/screens/StatisticsScreen.tsx
// Descrizione: Schermata principale per le statistiche lega (thin screen).
// Responsabilità: Orchestrare stato di caricamento/errore/vuoto e comporre sezioni/modale.
// Utilizzo: Invocata dalla route/tab delle leghe per mostrare top player per categorie.

// Import librerie di base
import { router } from 'expo-router';
import React, { useEffect, useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import type { ViewStyle } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { MemoCategorySection as CategorySection } from '../components/CategorySection';
import { LoadingState } from '../components/LoadingState';
import { useCategoryModal } from '../hooks/useCategoryModal';
import { getCategories, useLeagueStatistics } from '../hooks/useLeagueStatistics';
import { registerLeagueStatisticsI18n, ls } from '../i18n/register';
import { getCategoryFormatter } from '../utils/formatters';

export function StatisticsScreen({ leagueId }: { leagueId: string }) {
  registerLeagueStatisticsI18n();
  const {
    data,
    loading,
    status,
    error,
    partialError,
    refresh,
    failedCategories,
    retryCategory,
    minMatchesBlockedCategories,
    minimumMatchesRequired,
  } = useLeagueStatistics(leagueId);
  const modal = useCategoryModal(leagueId);
  const theme = useAppTheme();
  const categories = getCategories();
  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      loadingWrap: ViewStyle;
      pad: ViewStyle;
      scroll: ViewStyle;
    } = {
      container: { backgroundColor: theme.colors.transparent, flex: 1 },
      loadingWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      pad: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md },
      scroll: { flex: 1 },
    };

    return next;
  }, [theme]);

  useEffect(() => {
    track('Leagues.Statistics.Opened', { leagueId });
  }, [leagueId]);

  const onNavigatePlayer = useCallback((id: string) => {
    track('Leagues.Statistics.Navigate.Player', { id });
    router.push(`/player/${id}`);
  }, []);

  const isEmpty = Object.values(data).every((arr) => !Array.isArray(arr) || arr.length === 0);
  const showMinimumMatchesEmptyState =
    status === 'success' && isEmpty && minMatchesBlockedCategories.length > 0;

  return (
    <QueryState
      isLoading={loading}
      error={status === 'full-error' ? error : null}
      isEmpty={status === 'success' && isEmpty}
      renderLoading={() => (
        <View style={[styles.container, styles.loadingWrap]}>
          <LoadingState label={ls('loading', 'Caricamento statistiche...')} />
        </View>
      )}
      renderError={() => (
        <View style={[styles.container, styles.loadingWrap]}>
          <AppErrorState
            title={t('common.errorTitle', 'Errore')}
            subtitle={error?.message ?? ls('error', 'Si è verificato un errore')}
            onRetry={() => void refresh()}
            retryLabel={t('common.retry', 'Riprova')}
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={[styles.container, styles.loadingWrap]}>
          <AppEmptyState
            title={
              showMinimumMatchesEmptyState
                ? ls('minimumMatchesTitle', 'Statistiche in arrivo')
                : ls('empty', 'Nessun dato disponibile')
            }
            subtitle={
              showMinimumMatchesEmptyState
                ? ls(
                    'minimumMatchesSubtitle',
                    'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                    { count: minimumMatchesRequired },
                  )
                : undefined
            }
          />
        </View>
      )}
    >
      <View style={styles.container}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
          {status === 'partial-error' && partialError ? (
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={partialError.message}
              onRetry={() => void refresh()}
              retryLabel={t('common.retry', 'Riprova')}
              testID="statistics-partial-error"
            />
          ) : null}
          {categories.map((cat) => (
            <CategorySection
              key={cat.field}
              title={cat.title}
              items={data[cat.field] ?? []}
              expanded={modal.open && modal.field === cat.field}
              expandedItems={modal.open && modal.field === cat.field ? modal.data : []}
              loading={modal.open && modal.field === cat.field ? modal.loading : false}
              format={getCategoryFormatter(cat.field)}
              onMore={() => modal.onOpen({ title: cat.title, field: cat.field })}
              onLess={modal.onClose}
              onNavigatePlayer={onNavigatePlayer}
              failed={failedCategories.includes(cat.field)}
              onRetry={() => void retryCategory(cat.field)}
              emptyTitle={
                minMatchesBlockedCategories.includes(cat.field)
                  ? ls('minimumMatchesTitle', 'Statistiche in arrivo')
                  : undefined
              }
              emptySubtitle={
                minMatchesBlockedCategories.includes(cat.field)
                  ? ls(
                      'minimumMatchesSubtitle',
                      'Le classifiche per media vengono mostrate solo dopo almeno {{count}} presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
                      { count: minimumMatchesRequired },
                    )
                  : undefined
              }
            />
          ))}
        </ScrollView>
      </View>
    </QueryState>
  );
}
