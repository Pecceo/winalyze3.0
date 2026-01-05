// File: src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx
// Descrizione: Schermata del confronto pre-partita (thin screen, orchestration only).
// Responsabilità: Collegare hook e componenti presentazionali, senza logica di dominio.
// Utilizzo: Invocata dalla route/tab per mostrare il confronto tra squadre.

// Import librerie di base
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchPreMatchCompareEnabled } from '@/core/flags';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
// Import componenti/moduli interni
import { VirtualList } from '@/shared/list/VirtualList';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { FiltersChips } from '../components/FiltersChips';
import { LoadingState } from '../components/LoadingState';
import { PossessionCard } from '../components/PossessionCard';
import { StatCard } from '../components/StatCard';
import { SummaryTable } from '../components/SummaryTable';
import { UI_COLORS, UI_RADIUS, UI_SIZES, UI_SPACING } from '../constants/ui';
import { useCompareFilters } from '../hooks/useCompareFilters';
import { usePreMatchCompare } from '../hooks/usePreMatchCompare';
import { mc, registerMatchCompareI18n } from '../i18n/register';
import { useCompareStatsQuery } from '../services/queries';
import type { FilterMode } from '../types/filters';

const FILTER_MODE_OPTIONS: FilterMode[] = ['tutte', 'ultime5', 'ultime10'];

export type PreMatchCompareScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
};

// Nome e ruolo: PreMatchCompareScreen — orchestratore (thin) della UI di confronto pre-partita.
// Quando viene usato: route/tab pre-match nella sezione match upcoming.
// Note tecniche: delega logica ai hook, usa token per UI e i18n per copy.
export function PreMatchCompareScreen(props: PreMatchCompareScreenProps) {
  registerMatchCompareI18n();
  const featureEnabled = isMatchPreMatchCompareEnabled();

  const { filters, setFilterMode } = useCompareFilters({
    filterMode: { defaultValue: 'tutte', options: FILTER_MODE_OPTIONS },
  });
  const filterMode = filters.filterMode;

  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode,
    enabled: featureEnabled,
  });

  const { loading, errorMessage, statCards, possessionCard, onChangeFilter, isEmpty } =
    usePreMatchCompare({
      ...props,
      filterMode,
      setFilterMode,
      stats: statsQuery.data,
      isLoading: statsQuery.isLoading,
      isFetching: statsQuery.isFetching,
      error: statsQuery.error ?? null,
      enabled: featureEnabled,
    });

  useEffect(() => {
    if (!featureEnabled) {
      logger.info('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
      track('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
    }
  }, [featureEnabled, props.awayTeamId, props.homeTeamId, props.leagueId]);

  if (!featureEnabled) {
    return (
      <View style={styles.centered}>
        <AppEmptyState
          title={mc('disabled', 'Confronto temporaneamente disabilitato')}
        />
      </View>
    );
  }

  return (
    <QueryState
      isLoading={loading}
      error={statsQuery.error ?? null}
      isEmpty={isEmpty}
      renderLoading={() => <LoadingState label={mc('loading', 'Caricamento confronto...')} />}
      renderError={(error) => (
        <View style={styles.centered}>
          <AppErrorState
            title={
              errorMessage ??
              mc(
                'error.generic',
                'Si è verificato un errore durante il caricamento delle statistiche',
              )
            }
            debugMessage={error instanceof Error ? error.message : undefined}
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={styles.list}>
          <View style={styles.listContent}>
            <FiltersChips filterMode={filterMode} onChange={onChangeFilter} />
            <View style={styles.emptyCard}>
              <AppEmptyState
                title={mc('empty.title', 'Statistiche non disponibili')}
                subtitle={mc(
                  'empty.subtitle',
                  'Prova a cambiare filtro o ricarica per vedere se arrivano nuovi dati.',
                )}
                actionLabel={t('common.retry', 'Riprova')}
                onAction={() => statsQuery.refetch()}
              />
            </View>
          </View>
        </View>
      )}
    >
      <VirtualList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={statCards}
        renderItem={({ item }) => <StatCard card={item} />}
        keyExtractor={(item) => item.title}
        ListHeaderComponent={
          <FiltersChips filterMode={filterMode} onChange={onChangeFilter} />
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {possessionCard && <PossessionCard card={possessionCard} />}
            <SummaryTable
              statCards={statCards}
              homeTeam={props.homeTeam}
              awayTeam={props.awayTeam}
            />
          </View>
        }
        estimatedItemSize={UI_SIZES.statCardEstimated}
        showsVerticalScrollIndicator={false}
      />
    </QueryState>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', padding: UI_SPACING.xl },
  emptyCard: {
    backgroundColor: UI_COLORS.bg,
    borderRadius: UI_RADIUS.card,
    gap: UI_SPACING.md,
    padding: UI_SPACING.xl,
  },
  footer: { paddingBottom: UI_SPACING.xxl },
  list: { backgroundColor: UI_COLORS.bg },
  listContent: { padding: UI_SPACING.xl, paddingBottom: UI_SPACING.xxl },
});
