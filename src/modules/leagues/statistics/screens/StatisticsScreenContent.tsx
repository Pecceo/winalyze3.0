import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { App11FilterPanel } from '../components/App11FilterPanel';
import { App11Leaderboard } from '../components/App11Leaderboard';
import { App11MetricCatalog } from '../components/App11MetricCatalog';
import { App11MetricDetailSheet } from '../components/App11MetricDetailSheet';
import { registerLeagueStatisticsI18n, ls } from '../i18n/register';

import type { useApp11StatisticsScreenModel } from './useApp11StatisticsScreenModel';

type ScreenModel = ReturnType<typeof useApp11StatisticsScreenModel>;
type ChoiceProps = { selected: boolean; label: string; testID: string; onPress: () => void };

function Choice({ selected, label, testID, onPress }: ChoiceProps) {
  const theme = useAppTheme();
  const style = useMemo(
    () => ({
      alignItems: 'center' as const,
      backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
      borderColor: selected ? theme.colors.accent : theme.colors.border,
      borderRadius: theme.borderRadii.pill,
      borderWidth: 1,
      justifyContent: 'center' as const,
      minHeight: 42,
      paddingHorizontal: theme.spacing.md,
    }),
    [selected, theme],
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={style}
      testID={testID}
    >
      <Text
        style={{
          color: theme.colors.textPrimary,
          fontFamily: selected ? theme.fonts.semibold : theme.fonts.regular,
          fontSize: theme.fontSizes.xs,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function catalogCopy() {
  return {
    teamsTitle: ls('app11.catalog.teams', 'Statistiche squadre'),
    playersTitle: ls('app11.catalog.players', 'Statistiche giocatori'),
    seasonSubtitle: (season: string) =>
      ls('app11.catalog.season', 'Stagione completa · {{season}}', { season }),
    searchAccessibilityLabel: ls('app11.catalog.searchLabel', 'Cerca una statistica'),
    searchPlaceholder: ls('app11.catalog.searchPlaceholder', 'Cerca una statistica'),
    groupLabels: {
      attack: ls('app11.catalog.attack', 'Attacco'),
      defense: ls('app11.catalog.defense', 'Difesa'),
    },
    metrics: {
      team_goals_for: {
        title: ls('app11.metrics.goalsFor', 'Gol fatti'),
        description: ls(
          'app11.metrics.goalsForDescription',
          'Gol segnati nelle partite concluse e verificate.',
        ),
      },
      team_goals_against: {
        title: ls('app11.metrics.goalsAgainst', 'Gol subiti'),
        description: ls(
          'app11.metrics.goalsAgainstDescription',
          'Gol concessi nelle partite concluse e verificate.',
        ),
      },
      player_goals: {
        title: ls('app11.metrics.playerGoals', 'Gol'),
        description: ls(
          'app11.metrics.playerGoalsDescription',
          'Gol dei giocatori con fonte certificata.',
        ),
      },
    },
    available: ls('app11.catalog.available', 'Disponibile'),
    partial: ls('app11.catalog.partial', 'Parziale'),
    unavailable: ls('app11.catalog.unavailable', 'Non disponibile'),
    unavailableReason: ls('app11.catalog.unavailableReason', 'Fonte o copertura non certificate.'),
    otherUnavailable: ls('app11.catalog.otherUnavailable', 'Altre statistiche non disponibili'),
    noSearchResults: ls(
      'app11.catalog.noSearchResults',
      'Nessuna statistica corrisponde alla ricerca.',
    ),
    noMetrics: ls(
      'app11.catalog.noMetrics',
      'Al momento non ci sono statistiche certificate da mostrare.',
    ),
    loading: ls('app11.catalog.loading', 'Caricamento statistiche…'),
    error: ls('app11.catalog.error', 'Non è stato possibile caricare il catalogo.'),
    retry: ls('app11.action.retry', 'Riprova'),
  };
}

function leaderboardCopy() {
  return {
    rank: (rank: number) => ls('app11.leaderboard.rank', 'Posizione {{rank}}', { rank }),
    classified: ls('app11.leaderboard.classified', 'Classificata'),
    provisional: ls('app11.leaderboard.provisional', 'Provvisoria'),
    partial: ls('app11.leaderboard.partial', 'Disponibilità parziale'),
    partialPodium: ls('app11.leaderboard.partialPodium', 'Podio parziale'),
    empty: ls('app11.leaderboard.empty', 'Nessuna squadra da mostrare.'),
    unavailable: ls('app11.leaderboard.unavailable', 'Questa statistica non è disponibile.'),
    allZeroPodiumSuppressed: ls(
      'app11.leaderboard.zeroPodium',
      'Il podio non viene mostrato perché tutti i valori sono zero.',
    ),
    retry: ls('app11.action.retry', 'Riprova'),
    loadMore: ls('app11.leaderboard.loadMore', 'Mostra altre squadre'),
    loading: ls('app11.catalog.loading', 'Caricamento statistiche…'),
    sampleFilters: {
      all: ls('app11.sample.all', 'Tutte'),
      classified: ls('app11.leaderboard.classified', 'Classificate'),
      provisional: ls('app11.leaderboard.provisional', 'Provvisorie'),
    },
    sampleFilterAccessibility: ls('app11.sample.accessibility', 'Filtra per campione'),
    searchAccessibilityLabel: ls('app11.leaderboard.searchLabel', 'Cerca una squadra'),
    searchPlaceholder: ls('app11.leaderboard.searchPlaceholder', 'Cerca una squadra'),
  };
}

function filterCopy() {
  return {
    title: ls('app11.filters.title', 'Sede delle partite'),
    activeSummary: (count: number) =>
      ls('app11.filters.activeCount', '{{count}} filtri attivi', { count }),
    roleLabel: ls('app11.filters.role', 'Ruolo'),
    clubLabel: ls('app11.filters.club', 'Squadra'),
    venueLabel: ls('app11.filters.venue', 'Sede'),
    allRoles: ls('app11.filters.allRoles', 'Tutti i ruoli'),
    allClubs: ls('app11.filters.allClubs', 'Tutte le squadre'),
    clear: ls('app11.filters.clear', 'Azzera filtri'),
    venueOptions: {
      all: ls('app11.filters.allVenues', 'Tutte'),
      home: ls('app11.filters.home', 'Casa'),
      away: ls('app11.filters.away', 'Trasferta'),
    },
  };
}

function detailCopy() {
  return {
    close: ls('app11.action.close', 'Chiudi'),
    rank: (rank: number) => ls('app11.leaderboard.rank', 'Posizione {{rank}}', { rank }),
    sampleStatus: {
      classified: ls('app11.leaderboard.classified', 'Classificata'),
      provisional: ls('app11.leaderboard.provisional', 'Provvisoria'),
      unavailable: ls('app11.catalog.unavailable', 'Non disponibile'),
    },
    coverage: ls('app11.detail.coverageTitle', 'Copertura'),
    formula: ls('app11.detail.formulaTitle', 'Come si calcola'),
    benchmark: ls('app11.detail.benchmarkTitle', 'Media del campionato'),
    matchesTitle: ls('app11.detail.matchesTitle', 'Partite considerate'),
    emptyMatches: ls('app11.detail.emptyMatches', 'Non ci sono partite da mostrare.'),
    matchAction: (opponent: string) =>
      ls('app11.detail.matchAction', 'Apri la partita con {{opponent}}', { opponent }),
    profile: ls('app11.detail.profile', 'Apri profilo squadra'),
    explorePlayers: ls('app11.detail.explorePlayers', 'Esplora giocatori'),
    loading: ls('app11.catalog.loading', 'Caricamento statistiche…'),
    loadMore: ls('app11.detail.loadMore', 'Mostra altre partite'),
    retry: ls('app11.action.retry', 'Riprova'),
    error: ls('app11.detail.error', 'Non è stato possibile caricare le partite.'),
  };
}

export function StatisticsScreenContent({ model }: { model: ScreenModel }) {
  registerLeagueStatisticsI18n();
  const theme = useAppTheme();
  const styles = useMemo(
    () => ({
      root: { flex: 1, paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm },
      areaSwitch: {
        flexDirection: 'row' as const,
        gap: theme.spacing.xs,
        marginBottom: theme.spacing.sm,
      },
      controls: { gap: theme.spacing.xs, paddingBottom: theme.spacing.sm },
      controlLabel: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.xs,
      },
      controlRow: {
        flexDirection: 'row' as const,
        flexWrap: 'wrap' as const,
        gap: theme.spacing.xs,
      },
      toolbar: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        marginBottom: theme.spacing.xs,
      },
      update: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      updateText: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      updateActions: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        flexWrap: 'wrap' as const,
        gap: theme.spacing.xs,
        justifyContent: 'space-between' as const,
      },
      screenSurface: { flex: 1 },
      surfaceHidden: { display: 'none' as const },
      surfaceVisible: { display: 'flex' as const },
    }),
    [theme],
  );

  const selectedMetric = model.currentMetric?.id ?? null;
  const metricTitle =
    selectedMetric === 'team_goals_against'
      ? ls('app11.metrics.goalsAgainst', 'Gol subiti')
      : ls('app11.metrics.goalsFor', 'Gol fatti');
  const measureLabel =
    model.measure === 'total'
      ? ls('app11.measure.total', 'Totale')
      : ls('app11.measure.perMatch', 'Media per partita');
  const catalogLabels = catalogCopy();
  const rankingLabels = leaderboardCopy();
  const filtersLabels = filterCopy();
  const detailLabels = detailCopy();

  return (
    <View style={styles.root} testID="screen.league.statistics">
      <View
        style={[
          styles.screenSurface,
          model.showLeaderboard ? styles.surfaceHidden : styles.surfaceVisible,
        ]}
      >
        <View style={styles.areaSwitch} testID="league.statistics.app11.areaSwitch">
          {(['teams', 'players'] as const).map((area) => (
            <Choice
              key={area}
              selected={model.area === area}
              label={
                area === 'teams'
                  ? ls('app11.catalog.teams', 'Statistiche squadre')
                  : ls('app11.catalog.players', 'Statistiche giocatori')
              }
              testID={`league.statistics.app11.area.${area}`}
              onPress={() => model.onChangeArea(area)}
            />
          ))}
        </View>
        <App11MetricCatalog
          area={model.area}
          metrics={model.catalogMetrics}
          seasonLabel={model.seasonLabel}
          search={model.catalogSearch}
          onSearchChange={model.onChangeCatalogSearch}
          onSelectMetric={model.onSelectMetric}
          copy={catalogLabels}
          loadState={model.catalogLoadState}
          onRetry={model.catalogRetry}
        />
      </View>

      <View
        style={[
          styles.screenSurface,
          model.showLeaderboard ? styles.surfaceVisible : styles.surfaceHidden,
        ]}
      >
        <View style={styles.toolbar}>
          <Button
            mode="text"
            onPress={model.onBackToCatalog}
            testID="league.statistics.app11.backToCatalog"
          >
            {ls('app11.action.backToCatalog', 'Torna alle statistiche')}
          </Button>
          <Button
            mode="text"
            disabled={model.updateCheckStatus === 'checking'}
            onPress={() => void model.onCheckForUpdates()}
            testID="league.statistics.app11.checkUpdates"
          >
            {model.updateCheckStatus === 'checking'
              ? ls('app11.updates.checking', 'Controllo…')
              : ls('app11.updates.check', 'Controlla aggiornamenti')}
          </Button>
        </View>

        {model.updateAvailable ? (
          <View style={styles.update} testID="league.statistics.app11.updateAvailable">
            <View style={styles.updateActions}>
              <Text style={styles.updateText}>
                {ls('app11.updates.available', 'Sono disponibili dati più recenti.')}
              </Text>
              <Button
                mode="contained"
                onPress={model.onApplyAvailableUpdate}
                testID="league.statistics.app11.applyUpdate"
              >
                {ls('app11.updates.apply', 'Mostra i dati nuovi')}
              </Button>
            </View>
          </View>
        ) : null}
        {model.updateCheckStatus === 'current' ? (
          <Text style={styles.updateText} testID="league.statistics.app11.updateStatus.current">
            {ls('app11.updates.current', 'I dati mostrati sono aggiornati.')}
          </Text>
        ) : null}
        {model.updateCheckStatus === 'updated' && !model.updateAvailable ? (
          <Text style={styles.updateText} testID="league.statistics.app11.updateStatus.updated">
            {ls('app11.updates.updated', 'Sono stati caricati dati più recenti.')}
          </Text>
        ) : null}
        {model.updateCheckStatus === 'error' ? (
          <Text style={styles.updateText} testID="league.statistics.app11.updateStatus.error">
            {ls('app11.updates.error', 'Non è stato possibile controllare i dati nuovi.')}
          </Text>
        ) : null}

        <View style={styles.controls}>
          {model.currentMetric?.measures.includes('total') &&
          model.currentMetric.measures.includes('per_match') ? (
            <View>
              <Text style={styles.controlLabel}>
                {ls('app11.controls.measure', 'Valore mostrato')}
              </Text>
              <View style={styles.controlRow}>
                <Choice
                  selected={model.measure === 'total'}
                  label={ls('app11.measure.total', 'Totale')}
                  testID="league.statistics.app11.measure.total"
                  onPress={() => model.onMeasureChange('total')}
                />
                <Choice
                  selected={model.measure === 'per_match'}
                  label={ls('app11.measure.perMatch', 'Media per partita')}
                  testID="league.statistics.app11.measure.per_match"
                  onPress={() => model.onMeasureChange('per_match')}
                />
              </View>
            </View>
          ) : null}
          <View>
            <Text style={styles.controlLabel}>{ls('app11.controls.order', 'Ordine')}</Text>
            <View style={styles.controlRow}>
              <Choice
                selected={model.direction === 'desc'}
                label={ls('app11.controls.highToLow', 'Dal più alto')}
                testID="league.statistics.app11.direction.desc"
                onPress={() => model.onDirectionChange('desc')}
              />
              <Choice
                selected={model.direction === 'asc'}
                label={ls('app11.controls.lowToHigh', 'Dal più basso')}
                testID="league.statistics.app11.direction.asc"
                onPress={() => model.onDirectionChange('asc')}
              />
            </View>
          </View>
        </View>

        <App11Leaderboard
          title={metricTitle}
          measureLabel={measureLabel}
          rows={model.leaderboardRows}
          podium={model.leaderboardPodium}
          availability={model.leaderboardAvailability}
          comparable={model.leaderboardComparable}
          availabilityReason={model.leaderboardAvailabilityReason}
          allValuesZero={model.allValuesZero}
          coverageLabel={model.coverageLabel}
          populationSummary={model.populationSummary}
          searchValue={model.leaderboardSearch}
          onSearchChange={model.onSearchChange}
          barScale={model.barScale}
          loading={model.leaderboardLoading}
          error={model.leaderboardError}
          onRetry={model.onRetryRanking}
          onItemPress={model.onOpenDetail}
          copy={rankingLabels}
          headerAccessory={
            <App11FilterPanel
              area="teams"
              expanded={model.filtersExpanded}
              filters={{ roleId: null, clubId: null, venue: model.venue, sample: 'all' }}
              onExpandedChange={model.onFiltersExpandedChange}
              onChange={(changes) => {
                if (changes.venue) model.onVenueChange(changes.venue);
              }}
              copy={filtersLabels}
            />
          }
        />
      </View>

      <App11MetricDetailSheet
        visible={model.detailVisible}
        detail={model.detail}
        loadingMore={model.detailLoading}
        hasMore={model.hasDetailMore}
        error={model.detailError}
        onDismiss={model.onDismissDetail}
        onProfilePress={model.onProfilePress}
        onMatchPress={model.onMatchPress}
        onLoadMore={model.onLoadMoreDetail}
        onRetry={model.onRetryDetail}
        copy={detailLabels}
      />
    </View>
  );
}
