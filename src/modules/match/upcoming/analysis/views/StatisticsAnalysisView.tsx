import { ArrowLeftRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import SvgBase, { Line as SvgLine } from 'react-native-svg';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { AnalysisModeChips } from '../components/AnalysisModeChips';
import { ColumnSummary } from '../components/ColumnSummary';
import { LineInput } from '../components/LineInput';
import { LoadingState } from '../components/LoadingState';
import { LocationToggle } from '../components/LocationToggle';
import { MatchCard } from '../components/MatchCard';
import { StatTypeChips } from '../components/StatTypeChips';
import { usePreMatchAnalysis } from '../hooks/usePreMatchAnalysis';
import { ta } from '../i18n/register';
import { useLeagueAveragesQuery } from '../services/queries';
import type { StatType, Team } from '../types';

type SummaryData = { value: number; total: number; percentage: number };

// Sotto questa numerosità di partite l'hit-rate è poco affidabile.
const LOW_SAMPLE_THRESHOLD = 5;

// Mappa statistica -> stat_key di ai_stats_league_averages (per il benchmark di lega).
const STAT_LEAGUE_KEY: Partial<Record<StatType, string>> = {
  'Tiri Totali': 'shots',
  'Tiri In Porta': 'shots_on_target',
  Falli: 'fouls',
  Contrasti: 'tackles',
  Fuorigioco: 'offsides',
  "Calci d'Angolo": 'corners',
  'Cartellini Gialli': 'cards',
};

export type StatisticsAnalysisViewProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
  showClassicFallbackNotice?: boolean;
};

export function StatisticsAnalysisView(props: StatisticsAnalysisViewProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [homeColumnWidth, setHomeColumnWidth] = useState(0);
  const [awayColumnWidth, setAwayColumnWidth] = useState(0);
  const [homeColumnHeight, setHomeColumnHeight] = useState(0);
  const [awayColumnHeight, setAwayColumnHeight] = useState(0);
  const {
    loading,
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
    getNumericForMatch,
    getCardTone,

    onChangeMode,
    onChangeLocation,
    onChangeStat,
    onToggleAwayStats,
    onChangeLine,
    onAdjustLinea,
    isEmpty,
  } = usePreMatchAnalysis(props);

  // Contesto lega (benchmark): media della lega per la statistica selezionata.
  const leagueAveragesQuery = useLeagueAveragesQuery({
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
  });
  const leagueAverages = leagueAveragesQuery.data ?? {};
  const leagueKey = STAT_LEAGUE_KEY[selectedStat];
  const leagueAvg = leagueKey ? leagueAverages[leagueKey] : undefined;
  const leagueRef = leagueAvg
    ? analysisMode === 'U/O Partita'
      ? leagueAvg.matchTotal
      : (leagueAvg.homeFor + leagueAvg.awayFor) / 2
    : null;

  const perfMetrics = useMemo(
    () => ({
      analysisMode,
      availableStatsCount: availableStatButtons.length,
      awayMatchesCount: filteredAwayMatches.length,
      homeMatchesCount: filteredHomeMatches.length,
      marketFamily: 'statistics',
      selectedStat,
    }),
    [
      analysisMode,
      availableStatButtons.length,
      filteredAwayMatches.length,
      filteredHomeMatches.length,
      selectedStat,
    ],
  );
  const perfStatus: MatchPerfStatus = errorMessage ? 'error' : isEmpty ? 'empty' : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Analysis.Perf.Open',
    loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeam.id}:${props.awayTeam.id}:${props.homeLeagueId ?? props.leagueId}:${props.awayLeagueId ?? props.leagueId}:${props.seasonId ?? 'season:unknown'}:statistics`,
    scope: 'match.upcoming.analysis',
    status: perfStatus,
  });

  const isLineMode = analysisMode === 'U/O Squadra' || analysisMode === 'U/O Partita';
  const toSummaryData = (summary: typeof homeSummary): SummaryData => {
    if ('wins' in summary)
      return { value: summary.wins, total: summary.total, percentage: summary.percentage };
    if ('exceeded' in summary)
      return { value: summary.exceeded, total: summary.total, percentage: summary.percentage };
    return { value: 0, total: 0, percentage: 0 };
  };
  const homeData = toSummaryData(homeSummary);
  const awayData = toSummaryData(awaySummary);
  const leftLabel =
    analysisMode === 'U/O Squadra'
      ? !isAwayStats
        ? ta('labels.effettuati', 'Effettuati')
        : ta('labels.subiti', 'Subiti')
      : ta('labels.casa', 'Casa');
  const rightLabel =
    analysisMode === 'U/O Squadra'
      ? !isAwayStats
        ? ta('labels.subiti', 'Subiti')
        : ta('labels.effettuati', 'Effettuati')
      : ta('labels.trasferta', 'Trasferta');

  const maxBarValue = useMemo(() => {
    const values: number[] = [];
    filteredHomeMatches.forEach((m) => {
      const v = getNumericForMatch(m, props.homeTeam.id);
      if (typeof v === 'number' && Number.isFinite(v)) values.push(v);
    });
    filteredAwayMatches.forEach((m) => {
      const v = getNumericForMatch(m, props.awayTeam.id);
      if (typeof v === 'number' && Number.isFinite(v)) values.push(v);
    });
    return values.length ? Math.max(...values) : 0;
  }, [
    filteredHomeMatches,
    filteredAwayMatches,
    getNumericForMatch,
    props.awayTeam.id,
    props.homeTeam.id,
  ]);

  const lineValueNumber = Number.parseFloat(lineaValue);
  const lineRatio =
    isLineMode && Number.isFinite(lineValueNumber) && maxBarValue > 0
      ? Math.min(Math.max(lineValueNumber / maxBarValue, 0), 1)
      : null;
  const showLocationIcon = locationFilter === 'Tutte';
  const logoSize = Math.max(26, Math.round(theme.spacing.xl));
  const barOffset = logoSize + theme.spacing.sm;
  const homeLineLeft =
    lineRatio !== null && homeColumnWidth > 0
      ? barOffset + Math.max(0, homeColumnWidth - barOffset) * lineRatio
      : null;
  const awayLineLeft =
    lineRatio !== null && awayColumnWidth > 0
      ? barOffset + Math.max(0, awayColumnWidth - barOffset) * lineRatio
      : null;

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
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {props.showClassicFallbackNotice ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t(
                'match.prematch.classic.fallback.description',
                'Mostriamo i mercati statistici per questa visualizzazione.',
              )}
            </Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <AnalysisModeChips value={analysisMode} onChange={onChangeMode} />
        </View>

        <View style={styles.section}>
          <LocationToggle value={locationFilter} onChange={onChangeLocation} />
        </View>

        <View style={styles.section}>
          <StatTypeChips
            value={selectedStat}
            options={availableStatButtons}
            onChange={onChangeStat}
          />
        </View>

        {isLineMode ? (
          <View style={styles.lineSection}>
            <Text style={styles.lineHelp}>
              {ta('uiTitles.lineHint', 'Seleziona la linea per filtrare le partite')}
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
            {leagueRef !== null ? (
              <View style={styles.leagueRef} testID="analysis-league-ref">
                <Text style={styles.leagueRefText}>
                  {`${ta('summary.leagueAvg', 'Media lega')}: ${leagueRef.toFixed(1)}`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.ringsRow}>
          <View style={styles.ringColumn}>
            <ColumnSummary
              fraction={`${homeData.value}/${homeData.total}`}
              percentage={homeData.percentage}
              label={leftLabel}
              caption={
                homeData.total > 0 && homeData.total < LOW_SAMPLE_THRESHOLD
                  ? ta('summary.lowSample', 'pochi dati')
                  : undefined
              }
            />
          </View>
          <View style={styles.ringColumn}>
            <ColumnSummary
              fraction={`${awayData.value}/${awayData.total}`}
              percentage={awayData.percentage}
              label={rightLabel}
              caption={
                awayData.total > 0 && awayData.total < LOW_SAMPLE_THRESHOLD
                  ? ta('summary.lowSample', 'pochi dati')
                  : undefined
              }
            />
          </View>
          {analysisMode === 'U/O Squadra' ? (
            <Pressable
              onPress={onToggleAwayStats}
              accessibilityRole="button"
              accessibilityLabel={ta(
                'accessibility.toggleEffettuatiSubiti',
                'Toggle Effettuati/Subiti',
              )}
              testID="toggle-effettuati-subiti"
              style={({ pressed }) => [styles.switchBtnWrap, pressed && styles.switchBtnPressed]}
            >
              <ArrowLeftRight size={22} color={theme.colors.textPrimary} />
            </Pressable>
          ) : null}
        </View>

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

        <View style={styles.columnsRow}>
          <View
            style={styles.columnLeft}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setHomeColumnWidth(Math.round(width));
              setHomeColumnHeight(Math.round(height));
            }}
          >
            {homeLineLeft !== null && homeColumnHeight > 0 ? (
              <View pointerEvents="none" style={[styles.columnLineWrap, { left: homeLineLeft }]}>
                <SvgBase width={4} height={homeColumnHeight}>
                  <SvgLine
                    x1={2}
                    y1={0}
                    x2={2}
                    y2={homeColumnHeight}
                    stroke={theme.colors.white}
                    strokeWidth={2}
                    strokeDasharray="6 6"
                  />
                </SvgBase>
              </View>
            ) : null}
            {filteredHomeMatches.map((m) => (
              <MatchCard
                key={`home-${m.id}`}
                match={m}
                teamId={props.homeTeam.id}
                getValue={getStatForMatch}
                getNumericValue={getNumericForMatch}
                getTone={getCardTone}
                maxValue={maxBarValue}
                showLocationIcon={showLocationIcon}
                compactBar={analysisMode === '1X2'}
              />
            ))}
          </View>
          <View
            style={styles.columnRight}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setAwayColumnWidth(Math.round(width));
              setAwayColumnHeight(Math.round(height));
            }}
          >
            {awayLineLeft !== null && awayColumnHeight > 0 ? (
              <View pointerEvents="none" style={[styles.columnLineWrap, { left: awayLineLeft }]}>
                <SvgBase width={4} height={awayColumnHeight}>
                  <SvgLine
                    x1={2}
                    y1={0}
                    x2={2}
                    y2={awayColumnHeight}
                    stroke={theme.colors.white}
                    strokeWidth={2}
                    strokeDasharray="6 6"
                  />
                </SvgBase>
              </View>
            ) : null}
            {filteredAwayMatches.map((m) => (
              <MatchCard
                key={`away-${m.id}`}
                match={m}
                teamId={props.awayTeam.id}
                getValue={getStatForMatch}
                getNumericValue={getNumericForMatch}
                getTone={getCardTone}
                maxValue={maxBarValue}
                showLocationIcon={showLocationIcon}
                compactBar={analysisMode === '1X2'}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </QueryState>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    banner: {
      backgroundColor: theme.colors.warning,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    bannerText: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    columnLeft: { flex: 1, marginRight: theme.spacing.sm, position: 'relative' },
    columnLineWrap: {
      opacity: 0.95,
      position: 'absolute',
      top: 0,
      width: 4,
      zIndex: 5,
    },
    columnRight: { flex: 1, marginLeft: theme.spacing.sm, position: 'relative' },
    columnsRow: { flex: 1, flexDirection: 'row', marginTop: theme.spacing.lg },
    content: {
      paddingBottom: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    lineHelp: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    lineSection: { alignItems: 'center', marginBottom: theme.spacing.lg },
    leagueRef: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs / 1.5,
    },
    leagueRefText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    ringColumn: { alignItems: 'center', flex: 1 },
    ringsRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.lg,
      position: 'relative',
    },
    scroll: { backgroundColor: theme.colors.transparent, flex: 1 },
    section: { marginBottom: theme.spacing.lg },
    switchBtnPressed: { opacity: 0.7 },
    switchBtnWrap: {
      alignItems: 'center',
      height: Math.round(theme.spacing['4xl']),
      justifyContent: 'center',
      left: '50%',
      position: 'absolute',
      top: '50%',
      transform: [
        { translateX: -Math.round(theme.spacing['2xl']) },
        { translateY: -Math.round(theme.spacing['2xl']) },
      ],
      width: Math.round(theme.spacing['4xl']),
      zIndex: 10,
    },
  }) as const;
