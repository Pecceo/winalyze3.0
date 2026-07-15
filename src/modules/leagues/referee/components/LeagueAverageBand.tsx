// File: src/modules/leagues/referee/components/LeagueAverageBand.tsx
// Descrizione: Banda con la media di lega per la metrica attiva (riferimento del ranking).
// Responsabilità: Presentare il valore medio di campionato per la metrica selezionata.

import { Gauge } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';
import type { LeagueAverages, RefereeResults } from '../types';
import type { RefereeMetricDef } from '../utils/refereeMetrics';

type Props = {
  metric: RefereeMetricDef;
  averages: LeagueAverages;
  resultsAverages: RefereeResults;
  leagueName?: string | null;
};

export function LeagueAverageBand({ metric, averages, resultsAverages, leagueName }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      band: ViewStyle;
      left: ViewStyle;
      label: TextStyle;
      value: TextStyle;
    } = {
      band: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        flexShrink: 1,
      },
      left: {
        alignItems: 'center',
        flexDirection: 'row',
        flexShrink: 1,
        gap: theme.spacing.sm,
      },
      value: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
      },
    };
    return next;
  }, [theme]);

  const average = metric.getLeagueAvg(averages, resultsAverages);
  const prefix = rf('averages.leaguePrefix', 'Media');
  const name = leagueName?.trim();
  const label = name ? `${prefix} ${name} · ${metric.title}` : `${prefix} · ${metric.title}`;

  return (
    <View style={styles.band} testID="referee-average-band">
      <View style={styles.left}>
        <Gauge size={15} color={theme.colors.textMuted} />
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={styles.value}>{metric.format(average)}</Text>
    </View>
  );
}
