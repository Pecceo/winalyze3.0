// File: src/modules/match/upcoming/compare/components/PossessionCard.tsx
// Descrizione: Card di possesso palla con barra comparativa.
// Responsabilità: Mostrare percentuali di possesso Home/Away con color logic coerente.
// Utilizzo: Sezione inferiore nello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Import componenti/moduli interni (relativi)
import {
  UI_COLORS,
  UI_ELEVATION,
  UI_FONT_SIZE,
  UI_RADIUS,
  UI_SHADOW,
  UI_SIZES,
  UI_SPACING,
} from '../constants/ui';
import type { PossessionCard as PossessionCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import { toFixed1 } from '../utils/format';

type Props = { card: PossessionCardModel };

export function PossessionCard({ card }: Props) {
  const total = card.homeValue + card.awayValue;
  const homePct = total > 0 ? (card.homeValue / total) * 100 : 50;
  const awayPct = total > 0 ? (card.awayValue / total) * 100 : 50;
  const homeBetter = card.homeValue > card.awayValue;
  const awayBetter = card.awayValue > card.homeValue;
  const homeColor = homeBetter ? COLORS.positive : awayBetter ? COLORS.negative : COLORS.neutral;
  const awayColor = awayBetter ? COLORS.positive : homeBetter ? COLORS.negative : COLORS.neutral;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{card.title}</Text>

      <View style={styles.barHeaderRow}>
        <Text style={styles.valueText}>{toFixed1(card.homeValue)}%</Text>
        <Text style={styles.labelText}>{mc('labels.possession', 'Possesso')}</Text>
        <Text style={styles.valueText}>{toFixed1(card.awayValue)}%</Text>
      </View>
      <View style={styles.barBg}>
        <View style={{ flex: homePct, backgroundColor: homeColor }} />
        <View style={{ flex: awayPct, backgroundColor: awayColor }} />
      </View>
    </View>
  );
}

const COLORS = {
  bg: UI_COLORS.bg,
  neutral: UI_COLORS.neutral,
  negative: UI_COLORS.negative,
  positive: UI_COLORS.positive,
  shadow: UI_COLORS.shadow,
  text: UI_COLORS.text,
  track: UI_COLORS.track,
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
  labelText: { color: COLORS.text, fontSize: UI_FONT_SIZE.sm, fontWeight: '500' },
  title: {
    color: COLORS.text,
    fontSize: UI_FONT_SIZE.lg,
    fontWeight: '600',
    marginBottom: UI_SPACING.xl,
    textAlign: 'center',
  },
  valueText: { color: COLORS.text, fontSize: UI_FONT_SIZE.md, fontWeight: '600' },
});
