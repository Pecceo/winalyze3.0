// File: src/modules/match/upcoming/compare/components/PossessionCard.tsx
// Descrizione: Card di possesso palla con barra comparativa.
// Responsabilità: Mostrare percentuali di possesso Home/Away con color logic coerente.
// Utilizzo: Sezione inferiore nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { StyleSheet, View, Text } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import type { PossessionCard as PossessionCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import { toFixed1 } from '../utils/format';

type Props = { card: PossessionCardModel };

function getPossessionSegments(
  homeValue: number | null,
  awayValue: number | null,
  colors: { danger: string; success: string; muted: string },
) {
  const hasBothValues = homeValue !== null && awayValue !== null;
  const home = homeValue ?? 0;
  const away = awayValue ?? 0;
  const total = hasBothValues ? home + away : 0;
  const homePct = total > 0 ? (home / total) * 100 : 50;
  const awayPct = total > 0 ? (away / total) * 100 : 50;
  const homeBetter = hasBothValues && home > away;
  const awayBetter = hasBothValues && away > home;
  const homeColor = homeBetter ? colors.success : awayBetter ? colors.danger : colors.muted;
  const awayColor = awayBetter ? colors.success : homeBetter ? colors.danger : colors.muted;

  return {
    away: { backgroundColor: awayColor, flex: awayPct },
    home: { backgroundColor: homeColor, flex: homePct },
  } as const;
}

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
      boxShadow: [
        {
          blurRadius: 4,
          color: withAlpha(theme.colors.black, 0.1),
          offsetX: 0,
          offsetY: 2,
        },
      ],
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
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
  const segments = getPossessionSegments(card.homeValue, card.awayValue, {
    danger: theme.colors.danger,
    muted: theme.colors.textMuted,
    success: theme.colors.success,
  });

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
        <View style={segments.home} />
        <View style={segments.away} />
      </View>
    </View>
  );
}

// styles created inside component to keep theme typing + lint compatibility
