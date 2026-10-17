// File: src/modules/match/upcoming/compare/components/StatCard.tsx
// Descrizione: Card statistica con doppia barra (for/against) e blocco Valori Attesi.
// Responsabilità: Visualizzare i valori home/away con color logic e expected values calcolati.
// Utilizzo: Lista di card nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import type { StatCard as StatCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import type { ColorLogic } from '../utils/colorLogic';
import { isLeftBetter } from '../utils/colorLogic';
import { expected } from '../utils/expected';
import { toFixed1 } from '../utils/format';

type BarProps = {
  leftValue: number | null;
  rightValue: number | null;
  colorLogic: ColorLogic;
  label: string;
};

function getStatBarSegments(
  leftValue: number | null,
  rightValue: number | null,
  colorLogic: ColorLogic,
  colors: { danger: string; success: string; muted: string },
) {
  const hasBothValues = leftValue !== null && rightValue !== null;
  const left = leftValue ?? 0;
  const right = rightValue ?? 0;
  const total = hasBothValues ? left + right : 0;
  const leftPct = total > 0 ? (left / total) * 100 : 50;
  const rightPct = total > 0 ? (right / total) * 100 : 50;
  const leftBetter = hasBothValues && isLeftBetter(left, right, colorLogic);
  const rightBetter = hasBothValues && isLeftBetter(right, left, colorLogic);
  const leftColor = leftBetter ? colors.success : rightBetter ? colors.danger : colors.muted;
  const rightColor = rightBetter ? colors.success : leftBetter ? colors.danger : colors.muted;

  return {
    left: { backgroundColor: leftColor, flex: leftPct },
    right: { backgroundColor: rightColor, flex: rightPct },
  } as const;
}

// Nome e ruolo: StatBar — barra doppia per valori home/away.
// Quando viene usata: all'interno di StatCard per ogni sezione for/against.
// Note tecniche: calcola percentuali relative e applica color logic.
function StatBar({ leftValue, rightValue, colorLogic, label }: BarProps) {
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
    labelText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    sectionContainer: { marginBottom: theme.spacing.sm },
    valueText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
  });
  const segments = getStatBarSegments(leftValue, rightValue, colorLogic, {
    danger: theme.colors.danger,
    muted: theme.colors.textMuted,
    success: theme.colors.success,
  });

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.barHeaderRow}>
        <Text style={styles.valueText}>{leftValue === null ? '—' : toFixed1(leftValue)}</Text>
        <Text style={styles.labelText}>{label}</Text>
        <Text style={styles.valueText}>{rightValue === null ? '—' : toFixed1(rightValue)}</Text>
      </View>
      <View style={styles.barBg}>
        <View style={segments.left} />
        <View style={segments.right} />
      </View>
    </View>
  );
}

type Props = { card: StatCardModel };

// Nome e ruolo: StatCard — card statistica con barre e valori attesi.
// Quando viene usata: nella lista principale dello screen pre-match compare.
// Note tecniche: usa theme centralizzato e i18n; mostra expected values solo se richiesto.
export function StatCard({ card }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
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
    expectedCell: { alignItems: 'center', flex: 1 },
    expectedCellLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.xs,
    },
    expectedCellValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    expectedContainer: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      marginTop: theme.spacing.xl,
      paddingTop: theme.spacing.xl,
    },
    expectedRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    expectedTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
      marginBottom: theme.spacing.xl,
      textAlign: 'center',
    },
  });
  const homeExpected = expected(card.homeFor, card.awayAgainst);
  const awayExpected = expected(card.awayFor, card.homeAgainst);
  const matchExpected =
    homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{card.title}</Text>

      <StatBar
        leftValue={card.homeFor}
        rightValue={card.awayFor}
        colorLogic={card.forColorLogic}
        label={card.forLabel}
      />

      <StatBar
        leftValue={card.homeAgainst}
        rightValue={card.awayAgainst}
        colorLogic={card.againstColorLogic}
        label={card.againstLabel}
      />

      {card.hasExpectedValues && (
        <View style={styles.expectedContainer}>
          <Text style={styles.expectedTitle}>{mc('labels.expectedValues', 'Valori Attesi')}</Text>
          <View style={styles.expectedRow}>
            <View style={styles.expectedCell}>
              <Text style={styles.expectedCellLabel}>{mc('labels.home', 'Casa')}</Text>
              <Text style={styles.expectedCellValue}>
                {homeExpected === null ? '—' : toFixed1(homeExpected)}
              </Text>
            </View>
            <View style={styles.expectedCell}>
              <Text style={styles.expectedCellLabel}>{mc('labels.match', 'Partita')}</Text>
              <Text style={styles.expectedCellValue}>
                {matchExpected === null ? '—' : toFixed1(matchExpected)}
              </Text>
            </View>
            <View style={styles.expectedCell}>
              <Text style={styles.expectedCellLabel}>{mc('labels.away', 'Trasferta')}</Text>
              <Text style={styles.expectedCellValue}>
                {awayExpected === null ? '—' : toFixed1(awayExpected)}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

// styles created inside components to keep theme typing + lint compatibility
