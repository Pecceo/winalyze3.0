/* eslint-disable react-native/no-unused-styles */
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { formatWinAiCompact, formatWinAiPercent } from '../services/display';
import type {
  WinAiBankrollBetRow,
  WinAiBankrollPoint,
  WinAiBankrollSummary,
  WinAiBettingStrategy,
} from '../services/schemas';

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

type MetricCard = {
  key: string;
  label: string;
  value: string;
};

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

  const isFlat = strategy === 'macchiavelli';
  const selectedSummary = isFlat ? flatSummary : kellySummary;
  const selectedSeries = isFlat ? flatSeries : kellySeries;
  const accentColor = isFlat ? theme.colors.accent : theme.colors.warning;

  const metrics = useMemo<MetricCard[]>(
    () => [
      {
        key: 'bankroll',
        label: hw('metrics.bankroll', 'Bankroll'),
        value: `${formatWinAiCompact(selectedSummary.bankroll)}u`,
      },
      {
        key: 'profit',
        label: hw('metrics.profit', 'Profitto'),
        value: `${selectedSummary.profit >= 0 ? '+' : ''}${formatWinAiCompact(selectedSummary.profit)}u`,
      },
      {
        key: 'yield',
        label: hw('metrics.yield', 'Yield'),
        value: formatWinAiPercent(selectedSummary.yield),
      },
      {
        key: 'settled',
        label: hw('metrics.settled', 'Bets settle'),
        value: String(selectedSummary.betsSettled),
      },
    ],
    [selectedSummary],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        explainer: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.md,
          padding: theme.spacing.lg,
        },
        explainerPill: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        explainerPoints: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        metricCell: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.xs,
          minWidth: '47%',
          padding: theme.spacing.md,
        },
        metricsGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        stack: {
          gap: theme.spacing.lg,
        },
        strategyHeader: {
          gap: theme.spacing.sm,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.stack}>
      <View style={styles.explainer}>
        <AppText variant="sectionTitle">{hw('bankroll.title', 'Bankroll operativo')}</AppText>
        <AppText variant="bodyMuted">
          {hw(
            'bankroll.subtitle',
            'Confronta stake fisso e stake proporzionale sulla stessa base dati: quote calibrate, storico settle e lettura immediata della progressione.',
          )}
        </AppText>

        <View style={styles.explainerPoints}>
          {[
            hw('bankroll.point.calibrated', 'Quote calibrate'),
            hw('bankroll.point.history', 'Storico settle'),
            hw('bankroll.point.compare', 'Confronto Flat vs Stake'),
          ].map((point) => (
            <View key={point} style={styles.explainerPill}>
              <AppText variant="caption">{point}</AppText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.strategyHeader}>
        <StrategyToggle value={strategy} onChange={setStrategy} />
        <AppText variant="caption">
          {isFlat
            ? hw(
                'strategy.macchiavelli.subtitle',
                'Flat usa una puntata costante e rende subito leggibile il rendimento puro.',
              )
            : hw(
                'strategy.kelly_prudente.subtitle',
                'Stake adatta la size all’edge stimato per mostrare l’effetto della calibrazione.',
              )}
        </AppText>
      </View>

      <View style={styles.metricsGrid}>
        {metrics.map((metric) => (
          <View key={metric.key} style={styles.metricCell}>
            <AppText variant="caption">{metric.label}</AppText>
            <AppText variant="sectionTitle">{metric.value}</AppText>
          </View>
        ))}
      </View>

      <BankrollTrendChart accentColor={accentColor} series={selectedSeries} />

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
