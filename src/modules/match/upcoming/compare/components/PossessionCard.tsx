// File: src/modules/match/upcoming/compare/components/PossessionCard.tsx
// Descrizione: Card di possesso palla con barra comparativa.
// Responsabilità: Mostrare percentuali di possesso Home/Away con color logic coerente.
// Utilizzo: Sezione inferiore nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { StyleSheet, View, Text } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { PossessionCard as PossessionCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import { toFixed1 } from '../utils/format';

type Props = { card: PossessionCardModel };

export function PossessionCard({ card }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    barBg: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: Math.max(6, Math.round(theme.spacing.xs)),
      overflow: 'hidden',
    },
    barHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      elevation: 3,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
      shadowColor: theme.colors.black,
      shadowOffset: { height: 2, width: 0 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    labelText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
      marginBottom: theme.spacing.xl,
      textAlign: 'center',
    },
    valueText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
  });
  const hasBothValues = card.homeValue !== null && card.awayValue !== null;
  const homeValue = card.homeValue ?? 0;
  const awayValue = card.awayValue ?? 0;
  const total = hasBothValues ? homeValue + awayValue : 0;
  const homePct = total > 0 ? (homeValue / total) * 100 : 50;
  const awayPct = total > 0 ? (awayValue / total) * 100 : 50;
  const homeBetter = hasBothValues && homeValue > awayValue;
  const awayBetter = hasBothValues && awayValue > homeValue;
  const homeColor = homeBetter
    ? theme.colors.success
    : awayBetter
      ? theme.colors.danger
      : theme.colors.textMuted;
  const awayColor = awayBetter
    ? theme.colors.success
    : homeBetter
      ? theme.colors.danger
      : theme.colors.textMuted;
  const homeSegmentStyle = { backgroundColor: homeColor, flex: homePct } as const;
  const awaySegmentStyle = { backgroundColor: awayColor, flex: awayPct } as const;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{card.title}</Text>

      <View style={styles.barHeaderRow}>
        <Text style={styles.valueText}>
          {card.homeValue === null ? '—' : `${toFixed1(card.homeValue)}%`}
        </Text>
        <Text style={styles.labelText}>{mc('labels.possession', 'Possesso')}</Text>
        <Text style={styles.valueText}>
          {card.awayValue === null ? '—' : `${toFixed1(card.awayValue)}%`}
        </Text>
      </View>
      <View style={styles.barBg}>
        <View style={homeSegmentStyle} />
        <View style={awaySegmentStyle} />
      </View>
    </View>
  );
}

// styles created inside component to keep theme typing + lint compatibility
