/* eslint-disable react-native/no-unused-styles */
import { Info } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
  description: string;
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
  const [openMetric, setOpenMetric] = useState<string | null>(null);

  const isFlat = strategy === 'macchiavelli';
  const selectedSummary = isFlat ? flatSummary : kellySummary;
  const selectedSeries = isFlat ? flatSeries : kellySeries;
  const accentColor = isFlat ? theme.colors.accent : theme.colors.warning;

  const metrics = useMemo<MetricCard[]>(
    () => [
      {
        key: 'bankroll',
        description: hw(
          'metrics.bankroll.info',
          'Unità disponibili dopo aver applicato la strategia selezionata allo storico chiuso.',
        ),
        label: hw('metrics.bankroll', 'Bankroll'),
        value: `${formatWinAiCompact(selectedSummary.bankroll)}u`,
      },
      {
        key: 'profit',
        description: hw(
          'metrics.profit.info',
          'Differenza in unità tra bankroll iniziale e bankroll attuale.',
        ),
        label: hw('metrics.profit', 'Profitto'),
        value: `${selectedSummary.profit >= 0 ? '+' : ''}${formatWinAiCompact(selectedSummary.profit)}u`,
      },
      {
        key: 'yield',
        description: hw(
          'metrics.yield.info',
          'Profitto diviso per il volume puntato: misura il rendimento per unità investita.',
        ),
        label: hw('metrics.yield', 'Yield'),
        value: formatWinAiPercent(selectedSummary.yield),
      },
      {
        key: 'roi',
        description: hw(
          'metrics.roi.info',
          'Profitto rapportato al bankroll iniziale da 100 unità.',
        ),
        label: hw('metrics.roi', 'ROI'),
        value: formatWinAiPercent(selectedSummary.roi),
      },
      {
        key: 'settled',
        description: hw(
          'metrics.settled.info',
          'Numero di scommesse chiuse considerate nel calcolo.',
        ),
        label: hw('metrics.settled', 'Scommesse chiuse'),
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
        metricInfoButton: {
          padding: theme.spacing.xs,
        },
        metricTop: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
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
            <View style={styles.metricTop}>
              <AppText variant="caption">{metric.label}</AppText>
              <Pressable
                accessibilityLabel={`${metric.label}: info`}
                accessibilityRole="button"
                onPress={() =>
                  setOpenMetric((current) => (current === metric.key ? null : metric.key))
                }
                style={styles.metricInfoButton}
              >
                <Info size={15} color={theme.colors.textMuted} />
              </Pressable>
            </View>
            <AppText variant="sectionTitle">{metric.value}</AppText>
            {openMetric === metric.key ? (
              <AppText variant="caption">{metric.description}</AppText>
            ) : null}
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
