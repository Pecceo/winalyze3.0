// File: src/modules/match/upcoming/compare/components/StatCard.tsx
// Descrizione: Card statistica con doppia barra (for/against) e blocco Valori Attesi.
// Responsabilità: Visualizzare i valori home/away con color logic e expected values calcolati.
// Utilizzo: Lista di card nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import {
  UI_COLORS,
  UI_ELEVATION,
  UI_FONT_SIZE,
  UI_RADIUS,
  UI_SHADOW,
  UI_SIZES,
  UI_SPACING,
} from '../constants/ui';
import type { StatCard as StatCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import type { ColorLogic } from '../utils/colorLogic';
import { isLeftBetter } from '../utils/colorLogic';
import { expected } from '../utils/expected';
import { toFixed1 } from '../utils/format';
type BarProps = { leftValue: number; rightValue: number; colorLogic: ColorLogic; label: string };

// Nome e ruolo: StatBar — barra doppia per valori home/away.
// Quando viene usata: all'interno di StatCard per ogni sezione for/against.
// Note tecniche: calcola percentuali relative e applica color logic.
function StatBar({ leftValue, rightValue, colorLogic, label }: BarProps) {
  const total = leftValue + rightValue;
  const leftPct = total > 0 ? (leftValue / total) * 100 : 50;
  const rightPct = total > 0 ? (rightValue / total) * 100 : 50;
  const leftBetter = isLeftBetter(leftValue, rightValue, colorLogic);
  const rightBetter = isLeftBetter(rightValue, leftValue, colorLogic);
  const leftColor = leftBetter ? COLORS.positive : rightBetter ? COLORS.negative : COLORS.neutral;
  const rightColor = rightBetter ? COLORS.positive : leftBetter ? COLORS.negative : COLORS.neutral;

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.barHeaderRow}>
        <Text style={styles.valueText}>{toFixed1(leftValue)}</Text>
        <Text style={styles.labelText}>{label}</Text>
        <Text style={styles.valueText}>{toFixed1(rightValue)}</Text>
      </View>
      <View style={styles.barBg}>
        <View style={{ flex: leftPct, backgroundColor: leftColor }} />
        <View style={{ flex: rightPct, backgroundColor: rightColor }} />
      </View>
    </View>
  );
}

type Props = { card: StatCardModel };

// Nome e ruolo: StatCard — card statistica con barre e valori attesi.
// Quando viene usata: nella lista principale dello screen pre-match compare.
// Note tecniche: usa token UI e i18n; mostra expected values solo se richiesto.
export function StatCard({ card }: Props) {
  const homeExpected = expected(card.homeFor, card.awayAgainst);
  const awayExpected = expected(card.awayFor, card.homeAgainst);
  const matchExpected = homeExpected + awayExpected;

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
              <Text style={styles.expectedCellValue}>{toFixed1(homeExpected)}</Text>
            </View>
            <View style={styles.expectedCell}>
              <Text style={styles.expectedCellLabel}>{mc('labels.match', 'Partita')}</Text>
              <Text style={styles.expectedCellValue}>{toFixed1(matchExpected)}</Text>
            </View>
            <View style={styles.expectedCell}>
              <Text style={styles.expectedCellLabel}>{mc('labels.away', 'Trasferta')}</Text>
              <Text style={styles.expectedCellValue}>{toFixed1(awayExpected)}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const COLORS = {
  bg: UI_COLORS.bg,
  border: UI_COLORS.border,
  neutral: UI_COLORS.neutral,
  negative: UI_COLORS.negative,
  positive: UI_COLORS.positive,
  track: UI_COLORS.track,
  shadow: UI_COLORS.shadow,
  text: UI_COLORS.text,
};

const styles = StyleSheet.create({
  barBg: {
    backgroundColor: COLORS.track,
    borderRadius: UI_RADIUS.bar,
    flexDirection: 'row',
    height: UI_SIZES.barHeight,
    overflow: 'hidden',
  },
  barHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: UI_SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.bg,
    borderRadius: UI_RADIUS.card,
    elevation: UI_ELEVATION.card,
    marginBottom: UI_SPACING.lg,
    padding: UI_SPACING.lg,
    shadowColor: COLORS.shadow,
    shadowOffset: { height: UI_SHADOW.offsetY, width: UI_SHADOW.offsetX },
    shadowOpacity: UI_SHADOW.opacity,
    shadowRadius: UI_SHADOW.radius,
  },
  expectedCell: { alignItems: 'center', flex: 1 },
  expectedCellLabel: { color: COLORS.text, fontSize: UI_FONT_SIZE.xs, marginBottom: UI_SPACING.xs },
  expectedCellValue: { color: COLORS.text, fontSize: UI_FONT_SIZE.md, fontWeight: '600' },
  expectedContainer: {
    borderTopColor: COLORS.border,
    borderTopWidth: UI_SIZES.hairline,
    marginTop: UI_SPACING.xl,
    paddingTop: UI_SPACING.xl,
  },
  expectedRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  expectedTitle: {
    color: COLORS.text,
    fontSize: UI_FONT_SIZE.md,
    fontWeight: '600',
    marginBottom: UI_SPACING.sm,
    textAlign: 'center',
  },
  labelText: { color: COLORS.text, fontSize: UI_FONT_SIZE.sm, fontWeight: '500' },
  sectionContainer: { marginBottom: UI_SPACING.sm },
  title: {
    color: COLORS.text,
    fontSize: UI_FONT_SIZE.lg,
    fontWeight: '600',
    marginBottom: UI_SPACING.xl,
    textAlign: 'center',
  },
  valueText: { color: COLORS.text, fontSize: UI_FONT_SIZE.md, fontWeight: '600' },
});
