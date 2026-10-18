/* eslint-disable react-native/no-raw-text */
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Defs, LinearGradient as SvgGradient, Path, Stop, Svg } from 'react-native-svg';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { WINAI_BANKROLL_START } from '../constants';
import { hw } from '../i18n/register';
import { formatWinAiCompact, formatWinAiPercent } from '../services/display';
import type {
  WinAiBankrollBetRow,
  WinAiBankrollPoint,
  WinAiBankrollSummary,
  WinAiBettingStrategy,
} from '../services/schemas';
import { withAlpha } from '../utils/color';

import { BankrollBetsList } from './BankrollBetsList';
import { BankrollTrendChart } from './BankrollTrendChart';
import { StrategyToggle } from './StrategyToggle';

type BankrollInsightsPanelProps = {
  bets: WinAiBankrollBetRow[];
  canLoadMore?: boolean;
  flatSeries: WinAiBankrollPoint[];
  flatSummary: WinAiBankrollSummary;
  historyError?: string | null;
  kellySeries: WinAiBankrollPoint[];
  kellySummary: WinAiBankrollSummary;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

type AppThemeShape = ReturnType<typeof useAppTheme>;

function buildSparkline(series: WinAiBankrollPoint[]): { area: string; line: string } {
  const values = series.map((point) => point.bankroll);
  if (values.length < 2) return { area: '', line: '' };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const lastIndex = values.length - 1;
  const points = values.map((value, index) => ({
    x: (index / lastIndex) * 100,
    y: 28 - ((value - min) / range) * 26,
  }));
  const line = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');
  return { area: `${line} L 100 30 L 0 30 Z`, line };
}

export function BankrollInsightsPanel({
  bets,
  canLoadMore = false,
  flatSeries,
  flatSummary,
  historyError = null,
  kellySeries,
  kellySummary,
  loadingMore = false,
  onLoadMore,
}: BankrollInsightsPanelProps): React.ReactElement {
  const theme = useAppTheme();
  const [strategy, setStrategy] = useState<WinAiBettingStrategy>('macchiavelli');
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isFlat = strategy === 'macchiavelli';
  const summary = isFlat ? flatSummary : kellySummary;
  const series = isFlat ? flatSeries : kellySeries;

  const positive = summary.profit >= 0;
  const trendColor = positive ? theme.colors.accent : theme.colors.danger;
  const decided = summary.wins + summary.losses;
  const spark = useMemo(() => buildSparkline(series), [series]);

  const styles = useMemo(() => makeStyles(theme, trendColor), [theme, trendColor]);

  const gainLabel = `${positive ? '+' : ''}${formatWinAiCompact(summary.profit)}`;
  const winrate = decided > 0 ? formatWinAiPercent(summary.wins / decided) : '-';
  const roiLabel = `${summary.roi >= 0 ? '+' : ''}${formatWinAiPercent(summary.roi)}`;

  const details = [
    { key: 'yield', label: hw('metrics.yield', 'Yield'), value: formatWinAiPercent(summary.yield) },
    { key: 'roi', label: hw('metrics.roi', 'ROI'), value: formatWinAiPercent(summary.roi) },
    {
      key: 'turnover',
      label: hw('bankroll.details.turnover', 'Turnover'),
      value: `${formatWinAiCompact(summary.turnover)}u`,
    },
    {
      key: 'capital',
      label: hw('metrics.bankroll', 'Capitale'),
      value: `${formatWinAiCompact(summary.bankroll)}u`,
    },
  ];

  return (
    <View style={styles.stack}>
      <View style={styles.strategyHeader}>
        <StrategyToggle value={strategy} onChange={setStrategy} />
        <AppText variant="caption" style={styles.strategyHint}>
          {isFlat
            ? hw(
                'strategy.macchiavelli.subtitle',
                'Punti sempre uguale su ogni consiglio: rende leggibile il rendimento puro.',
              )
            : hw(
                'strategy.kelly_prudente.subtitle',
                'Punti di più dove il vantaggio stimato è maggiore: amplifica l’effetto della calibrazione.',
              )}
        </AppText>
      </View>

      {/* Hero capitale */}
      <LinearGradient
        colors={[withAlpha(trendColor, 0.16), theme.colors.surface]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.hero}
      >
        <AppText variant="caption" style={styles.eyebrow}>
          {hw('bankroll.hero.eyebrow', 'Se avessi seguito WinAI')}
        </AppText>
        <AppText variant="bodyMuted" style={styles.heroTitle}>
          {hw('bankroll.hero.title', 'Il tuo capitale')}
        </AppText>
        <View style={styles.capRow}>
          <AppText style={styles.capFrom}>{formatWinAiCompact(WINAI_BANKROLL_START)}</AppText>
          <AppText style={styles.capArrow}>→</AppText>
          <AppText style={styles.capTo}>{formatWinAiCompact(summary.bankroll)}</AppText>
          <View style={styles.chip}>
            <AppText style={styles.chipText}>{roiLabel}</AppText>
          </View>
        </View>

        {spark.line ? (
          <Svg width="100%" height={46} viewBox="0 0 100 30" preserveAspectRatio="none">
            <Defs>
              <SvgGradient id="winaiBankSpark" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={trendColor} stopOpacity={0.35} />
                <Stop offset="1" stopColor={trendColor} stopOpacity={0} />
              </SvgGradient>
            </Defs>
            <Path d={spark.area} fill="url(#winaiBankSpark)" />
            <Path
              d={spark.line}
              fill="none"
              stroke={trendColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </Svg>
        ) : null}
      </LinearGradient>

      {/* Metriche semplici */}
      <View style={styles.metricRow}>
        <View style={styles.metric}>
          <AppText style={[styles.metricValue, positive ? styles.metricGain : styles.metricLoss]}>
            {gainLabel}
          </AppText>
          <AppText variant="caption" style={styles.metricLabel}>
            {hw('bankroll.metric.gain', 'Guadagno')}
          </AppText>
        </View>
        <View style={styles.metric}>
          <AppText style={styles.metricValue}>{winrate}</AppText>
          <AppText variant="caption" style={styles.metricLabel}>
            {hw('bankroll.metric.winrate', 'Vincenti')}
          </AppText>
        </View>
        <View style={styles.metric}>
          <AppText style={styles.metricValue}>{String(summary.betsSettled)}</AppText>
          <AppText variant="caption" style={styles.metricLabel}>
            {hw('bankroll.metric.bets', 'Scommesse')}
          </AppText>
        </View>
      </View>

      {/* Record */}
      {decided > 0 ? (
        <View style={styles.record}>
          <View style={styles.recordBar}>
            <View style={[styles.recordWin, { flex: Math.max(summary.wins, 0.001) }]} />
            <View style={[styles.recordLoss, { flex: Math.max(summary.losses, 0.001) }]} />
          </View>
          <AppText variant="caption" style={styles.recordLabel}>
            <AppText variant="caption" style={styles.recordWon}>
              {hw('bankroll.record.won', '{{count}} vinte', { count: summary.wins })}
            </AppText>
            {' · '}
            <AppText variant="caption" style={styles.recordLost}>
              {hw('bankroll.record.lost', '{{count}} perse', { count: summary.losses })}
            </AppText>
          </AppText>
        </View>
      ) : null}

      {/* Dettagli tecnici a scomparsa */}
      <View style={styles.details}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDetailsOpen((current) => !current)}
          style={styles.detailsToggle}
          testID="winai-bankroll-details"
        >
          {detailsOpen ? (
            <ChevronDown size={16} color={theme.colors.textMuted} />
          ) : (
            <ChevronRight size={16} color={theme.colors.textMuted} />
          )}
          <AppText variant="caption" style={styles.detailsToggleText}>
            {hw('bankroll.details.toggle', 'Dettagli tecnici')}
          </AppText>
        </Pressable>
        {detailsOpen ? (
          <View style={styles.detailsGrid}>
            {details.map((item) => (
              <View key={item.key} style={styles.detailItem}>
                <AppText variant="caption" style={styles.detailLabel}>
                  {item.label}
                </AppText>
                <AppText variant="label">{item.value}</AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <BankrollTrendChart accentColor={trendColor} series={series} />

      <BankrollBetsList
        items={bets}
        canLoadMore={canLoadMore}
        errorMessage={historyError}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
      />
    </View>
  );
}

function makeStyles(theme: AppThemeShape, trendColor: string) {
  const styles: {
    capArrow: TextStyle;
    capFrom: TextStyle;
    capRow: ViewStyle;
    capTo: TextStyle;
    chip: ViewStyle;
    chipText: TextStyle;
    detailItem: ViewStyle;
    detailLabel: TextStyle;
    details: ViewStyle;
    detailsGrid: ViewStyle;
    detailsToggle: ViewStyle;
    detailsToggleText: TextStyle;
    eyebrow: TextStyle;
    hero: ViewStyle;
    heroTitle: TextStyle;
    metric: ViewStyle;
    metricGain: TextStyle;
    metricLabel: TextStyle;
    metricLoss: TextStyle;
    metricRow: ViewStyle;
    metricValue: TextStyle;
    record: ViewStyle;
    recordBar: ViewStyle;
    recordLabel: TextStyle;
    recordLost: TextStyle;
    recordLoss: ViewStyle;
    recordWin: ViewStyle;
    recordWon: TextStyle;
    stack: ViewStyle;
    strategyHeader: ViewStyle;
    strategyHint: TextStyle;
  } = {
    stack: { gap: theme.spacing.lg },
    strategyHeader: { gap: theme.spacing.sm },
    strategyHint: { color: theme.colors.textMuted, lineHeight: 18 },
    hero: {
      borderColor: withAlpha(trendColor, 0.3),
      borderRadius: theme.borderRadii.xl,
      borderWidth: 1,
      overflow: 'hidden',
      padding: theme.spacing.lg,
    },
    eyebrow: {
      color: trendColor,
      fontFamily: theme.fonts.bold,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    heroTitle: { marginTop: 2 },
    capRow: { alignItems: 'flex-end', flexDirection: 'row', gap: theme.spacing.sm, marginTop: 4 },
    capFrom: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    capArrow: { color: theme.colors.textMuted, fontSize: theme.fontSizes.lg },
    capTo: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.display,
    },
    chip: {
      backgroundColor: withAlpha(trendColor, 0.16),
      borderColor: withAlpha(trendColor, 0.4),
      borderRadius: theme.borderRadii.pill,
      borderWidth: 1,
      marginLeft: 'auto',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    chipText: { color: trendColor, fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.md },
    metricRow: { flexDirection: 'row', gap: theme.spacing.sm },
    metric: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      flex: 1,
      paddingVertical: theme.spacing.md,
    },
    metricValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    metricGain: { color: theme.colors.accent },
    metricLoss: { color: theme.colors.danger },
    metricLabel: {
      color: theme.colors.textMuted,
      letterSpacing: 0.4,
      marginTop: 2,
      textTransform: 'uppercase',
    },
    record: { gap: theme.spacing.xs },
    recordBar: {
      borderRadius: theme.borderRadii.pill,
      flexDirection: 'row',
      gap: 2,
      height: 9,
      overflow: 'hidden',
    },
    recordWin: { backgroundColor: theme.colors.accent },
    recordLoss: { backgroundColor: theme.colors.danger },
    recordLabel: { color: theme.colors.textMuted },
    recordWon: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
    recordLost: { color: theme.colors.danger, fontFamily: theme.fonts.semibold },
    details: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      overflow: 'hidden',
    },
    detailsToggle: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    detailsToggleText: { color: theme.colors.textSecondary, fontFamily: theme.fonts.semibold },
    detailsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
    },
    detailItem: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
      minWidth: '46%',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    detailLabel: { color: theme.colors.textMuted },
  };

  return StyleSheet.create(styles);
}
