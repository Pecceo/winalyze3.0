// File: src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx
// Thin screen: usa hook + componenti. UI e calcoli invariati.

import { Image } from 'expo-image';
import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import helper/utilità

import { AnalysisModeChips } from '../components/AnalysisModeChips';
import { ColumnSummary } from '../components/ColumnSummary';
import { LineInput } from '../components/LineInput';
import { LoadingState } from '../components/LoadingState';
import { LocationToggle } from '../components/LocationToggle';
import { MatchCard } from '../components/MatchCard';
import { StatTypeChips } from '../components/StatTypeChips';
import { usePreMatchAnalysis } from '../hooks/usePreMatchAnalysis';
import { registerMatchAnalysisI18n, ta } from '../i18n/register';
import type { Team } from '../types';

export type PreMatchAnalysisScreenProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
};

export function PreMatchAnalysisScreen(props: PreMatchAnalysisScreenProps) {
  registerMatchAnalysisI18n();
  const {
    loading,
  // error,
    errorMessage,
    refetch,

    analysisMode,
    locationFilter,
    selectedStat,
    isAwayStats,
    lineaValue,

  availableStatButtons,

    filteredHomeMatches,
    filteredAwayMatches,

    homeSummary,
    awaySummary,

    getStatForMatch,
    getCardColor,

    onChangeMode,
    onChangeLocation,
    onChangeStat,
    onToggleAwayStats,
    onChangeLine,
    onAdjustLinea,
    isEmpty,
    page,
    loadNextPage,
    loadPrevPage,
  } = usePreMatchAnalysis(props);

  let homeSummaryText = '';
  if (analysisMode !== '1X2' && 'exceeded' in homeSummary) {
    homeSummaryText = `${ta('labels.superata', 'Linea superata')} ${homeSummary.exceeded}/${homeSummary.total} (${homeSummary.percentage}%)`;
  } else if ('wins' in homeSummary) {
    homeSummaryText = `${ta('labels.vittoria', 'Vittoria')} ${homeSummary.wins}/${homeSummary.total} (${homeSummary.percentage}%)`;
  }
  let awaySummaryText = '';
  if (analysisMode !== '1X2' && 'exceeded' in awaySummary) {
    awaySummaryText = `${ta('labels.superata', 'Linea superata')} ${awaySummary.exceeded}/${awaySummary.total} (${awaySummary.percentage}%)`;
  } else if ('wins' in awaySummary) {
    awaySummaryText = `${ta('labels.vittoria', 'Vittoria')} ${awaySummary.wins}/${awaySummary.total} (${awaySummary.percentage}%)`;
  }

  return (
    <QueryState
      isLoading={loading}
      error={errorMessage ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={errorMessage ?? ta('error.generic', 'Si è verificato un errore')}
          onRetry={refetch}
          retryLabel={ta('retry', 'Riprova')}
          debugMessage={errorMessage ?? undefined}
        />
      )}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.title} testID="title-mode">
          {ta('uiTitles.mode', 'Modalità Analisi')}
        </Text>
        <AnalysisModeChips value={analysisMode} onChange={onChangeMode} />
      </View>
      <View style={styles.section}>
        <Text style={styles.title} testID="title-filter">
          {ta('uiTitles.filter', 'Filtro Partite')}
        </Text>
        <LocationToggle value={locationFilter} onChange={onChangeLocation} />
      </View>

      <View style={styles.section}>
        <Text style={styles.title} testID="title-stats">
          {ta('uiTitles.stats', 'Statistiche')}
        </Text>
        <StatTypeChips
          value={selectedStat}
          options={availableStatButtons}
          onChange={onChangeStat}
        />
      </View>

      {(analysisMode === 'U/O Squadra' || analysisMode === 'U/O Partita') && (
        <View style={styles.sectionCenter}>
          <Text style={styles.title} testID="title-line">
            {ta('labels.linea', 'Linea')}
          </Text>
          <LineInput
            value={lineaValue}
            onChange={onChangeLine}
            onAdjust={onAdjustLinea}
            placeholder={
              selectedStat === 'Possesso Palla'
                ? ta('labels.lineaPlaceholderPossesso', 'es. 60.5%')
                : ta('labels.lineaPlaceholder', 'es. 6.5')
            }
          />
        </View>
      )}

      {/* Header squadre */}
      <View style={styles.teamsRow}>
        <View style={styles.center}>
          <View style={styles.teamsInnerRow}>
            <Image
              source={{ uri: props.homeTeam.logo }}
              style={styles.teamIconLeft}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
            <Text style={styles.teamName}>{props.homeTeam.name}</Text>
            <Text style={styles.teamName}>-</Text>
            <Text style={styles.teamName}>{props.awayTeam.name}</Text>
            <Image
              source={{ uri: props.awayTeam.logo }}
              style={styles.teamIconRight}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </View>
        </View>
      </View>

      {/* Indicatori riepilogo colonne */}
      <View style={styles.summaryRow}>
        <View style={styles.flexCenter}>
          <ColumnSummary _mode={analysisMode !== '1X2' ? 'U/O' : '1X2'} text={homeSummaryText} />
        </View>
        <View style={styles.flexCenter}>
          <ColumnSummary _mode={analysisMode !== '1X2' ? 'U/O' : '1X2'} text={awaySummaryText} />
        </View>
      </View>

      {/* Stato vuoto: suggerimenti e reset filtri */}
      {isEmpty && (
        <AppEmptyState
          title={ta(
            'empty.message',
            'Nessuna partita trovata con questi filtri. Prova a cambiare modalità/statistica o togliere Casa/Trasferta.',
          )}
          actionLabel={ta('empty.reset', 'Reset filtri')}
          onAction={() => {
            onChangeLocation('Tutte');
            onChangeStat('Tiri Totali');
            onChangeMode('U/O Squadra');
            onChangeLine('');
          }}
        />
      )}

      {/* Switch Effettuati/Subiti solo per U/O Squadra */}
      {analysisMode === 'U/O Squadra' && (
        <View style={styles.switchWrap}>
          <View style={styles.switchRow}>
            <View style={styles.flexCenter}>
              <View style={styles.switchPill}>
                <Text style={styles.switchLabel} testID="label-eff-sub-left">
                  {!isAwayStats
                    ? ta('labels.effettuati', 'Effettuati')
                    : ta('labels.subiti', 'Subiti')}
                </Text>
              </View>
            </View>
            <View style={styles.flexCenter}>
              <View style={styles.switchPill}>
                <Text style={styles.switchLabel} testID="label-eff-sub-right">
                  {!isAwayStats
                    ? ta('labels.subiti', 'Subiti')
                    : ta('labels.effettuati', 'Effettuati')}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.switchBtnWrap}>
            <Text
              onPress={onToggleAwayStats}
              style={styles.fakeSwitchBtn}
              accessibilityRole="button"
              accessibilityLabel="Toggle Effettuati/Subiti"
              testID="toggle-effettuati-subiti"
            >
              ↔
            </Text>
          </View>
        </View>
      )}

      {/* Due colonne cards */}
      <View style={styles.columnsRow}>
        <View style={styles.columnLeft}>
          {filteredHomeMatches.map((m) => (
            <MatchCard
              key={`home-${m.id}`}
              match={m}
              teamId={props.homeTeam.id}
              getValue={getStatForMatch}
              getBorderColor={getCardColor}
            />
          ))}
        </View>
        <View style={styles.columnRight}>
          {filteredAwayMatches.map((m) => (
            <MatchCard
              key={`away-${m.id}`}
              match={m}
              teamId={props.awayTeam.id}
              getValue={getStatForMatch}
              getBorderColor={getCardColor}
            />
          ))}
        </View>
      </View>

      {/* Paginazione semplice */}
      <View style={styles.paginationRow}>
        <Text
          onPress={loadPrevPage}
          style={styles.pageBtn}
          accessibilityRole="button"
          accessibilityLabel={ta('pagination.prev', 'Pagina precedente')}
          testID="pagination-prev"
        >
          {ta('pagination.prevShort', '← Prev')}
        </Text>
        <Text style={styles.pageInfo} testID="pagination-info">
          {ta('pagination.page', 'Pagina')} {page}
        </Text>
        <Text
          onPress={loadNextPage}
          style={styles.pageBtn}
          accessibilityRole="button"
          accessibilityLabel={ta('pagination.next', 'Pagina successiva')}
          testID="pagination-next"
        >
          {ta('pagination.nextShort', 'Next →')}
        </Text>
      </View>
      </ScrollView>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  columnLeft: { flex: 1, marginRight: 6 },
  columnRight: { flex: 1, marginLeft: 6 },
  columnsRow: { flex: 1, flexDirection: 'row' },
  content: { paddingBottom: 20 },
  fakeSwitchBtn: {
    backgroundColor: UI_COLORS.accent,
    borderRadius: 20,
    color: UI_COLORS.bg,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  flexCenter: { alignItems: 'center', flex: 1 },
  pageBtn: {
    color: UI_COLORS.accent,
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 16,
  },
  pageInfo: { color: UI_COLORS.text, fontSize: 14, fontWeight: '600' },
  paginationRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 12,
  },
  scroll: { backgroundColor: UI_COLORS.bg, flex: 1 },
  section: { padding: 16 },
  sectionCenter: { alignItems: 'center', padding: 16 },
  summaryRow: { alignItems: 'flex-start', flexDirection: 'row', marginBottom: 12 },
  switchBtnWrap: { left: '50%', marginLeft: -20, position: 'absolute', top: 0, zIndex: 10 },
  switchLabel: { color: UI_COLORS.text, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  switchPill: { paddingHorizontal: 16, paddingVertical: 4 },
  switchRow: { alignItems: 'center', flexDirection: 'row', marginBottom: 4 },
  switchWrap: { marginBottom: 16, position: 'relative' },
  teamIconLeft: { height: 28, marginRight: 8, width: 28 },
  teamIconRight: { height: 28, marginLeft: 8, width: 28 },
  teamName: { color: UI_COLORS.text, fontSize: 16, fontWeight: '700', marginHorizontal: 8 },
  teamsInnerRow: { alignItems: 'center', flexDirection: 'row', marginBottom: 8 },
  teamsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { color: UI_COLORS.text, fontSize: 16, fontWeight: '600', marginBottom: 8 },
});
