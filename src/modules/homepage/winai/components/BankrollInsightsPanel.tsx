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
        key: 'roi',
        label: hw('metrics.roi', 'ROI'),
        value: formatWinAiPercent(selectedSummary.roi),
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

      <BankrollTrendChart accentColor={accentColor} series={selectedSeries} />

      <View style={styles.metricsGrid}>
        {metrics.map((metric) => (
          <View key={metric.key} style={styles.metricCell}>
            <AppText variant="caption">{metric.label}</AppText>
            <AppText variant="sectionTitle">{metric.value}</AppText>
          </View>
        ))}
      </View>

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
