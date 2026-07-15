// File: src/modules/leagues/quotes/components/OutcomeCard.tsx
// Descrizione: Card di un singolo outcome: notazione, quota migliore + bookmaker, confronto
//   di tutti i book (espandibile) e badge "miglior valore".
// Responsabilità: Presentazionale puro su un OutcomeGroup normalizzato.

import { ChevronDown, TrendingUp } from 'lucide-react-native';
import React, { memo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';
import type { OutcomeBook, OutcomeTone } from '../utils/outcomeModel';

type Props = {
  chipLabel: string;
  tone: OutcomeTone;
  best: OutcomeBook;
  books: OutcomeBook[];
  isBestValue: boolean;
  testID?: string;
};

export const OutcomeCard = memo(function OutcomeCard({
  chipLabel,
  tone,
  best,
  books,
  isBestValue,
  testID,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = books.length > 1;
  const chipStyle =
    tone === 'pos' ? styles.chipPos : tone === 'neg' ? styles.chipNeg : styles.chipNeutral;
  const chipTextStyle =
    tone === 'pos'
      ? styles.chipTextPos
      : tone === 'neg'
        ? styles.chipTextNeg
        : styles.chipTextNeutral;

  return (
    <View style={styles.card} testID={testID}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${chipLabel} ${best.bookmakerName} ${best.value.toFixed(2)}`}
        disabled={!canExpand}
        onPress={() => canExpand && setExpanded((prev) => !prev)}
        testID={testID ? `${testID}.header` : undefined}
      >
        <View>
          <View style={styles.row}>
            <View style={styles.left}>
              <View style={[styles.chip, chipStyle]}>
                <Text style={[styles.chipText, chipTextStyle]} numberOfLines={1}>
                  {chipLabel}
                </Text>
              </View>
              {isBestValue ? (
                <View style={styles.valueBadge}>
                  <TrendingUp size={12} color={tokens.colors.accent} />
                  <Text style={styles.valueBadgeText}>{lq('value.badge', 'Miglior valore')}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.bestWrap}>
              <Text style={styles.bestValue}>{best.value.toFixed(2)}</Text>
              <Text style={styles.bestBook} numberOfLines={1}>
                {best.bookmakerName}
              </Text>
            </View>
          </View>

          {canExpand ? (
            <View style={styles.expandRow}>
              <Text style={styles.expandText}>
                {expanded
                  ? lq('odds.collapse', 'Nascondi quote')
                  : lq('odds.compareCount', `Confronta ${books.length} bookmaker`, {
                      count: books.length,
                    })}
              </Text>
              <ChevronDown
                size={16}
                color={tokens.colors.textDim}
                style={expanded ? styles.chevronOpen : undefined}
              />
            </View>
          ) : null}
        </View>
      </TouchableRipple>

      {expanded ? (
        <View style={styles.grid}>
          {books.map((book, index) => (
            <View key={book.bookmakerId} style={[styles.tile, index === 0 && styles.tileBest]}>
              <Text style={styles.tileBook} numberOfLines={1}>
                {book.bookmakerName}
              </Text>
              <Text style={[styles.tileValue, index === 0 && styles.tileValueBest]}>
                {book.value.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
});

OutcomeCard.displayName = 'OutcomeCard';

const styles = StyleSheet.create({
  bestBook: {
    color: tokens.colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  bestValue: {
    color: tokens.colors.text,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
  },
  bestWrap: {
    alignItems: 'flex-end',
  },
  card: {
    backgroundColor: tokens.colors.surface,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: tokens.spacing.sm,
    overflow: 'hidden',
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: 5,
  },
  chipNeg: {
    backgroundColor: tokens.colors.dangerSoft,
  },
  chipNeutral: {
    backgroundColor: tokens.colors.surfaceAlt,
  },
  chipPos: {
    backgroundColor: tokens.colors.successSoft,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextNeg: {
    color: tokens.colors.danger,
  },
  chipTextNeutral: {
    color: tokens.colors.text,
  },
  chipTextPos: {
    color: tokens.colors.success,
  },
  expandRow: {
    alignItems: 'center',
    borderTopColor: tokens.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: tokens.spacing.xs,
    justifyContent: 'center',
    marginTop: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
  },
  expandText: {
    color: tokens.colors.textDim,
    fontSize: 12,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
  left: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 1,
    gap: tokens.spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tile: {
    backgroundColor: tokens.colors.surfaceAlt,
    borderRadius: tokens.radius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minWidth: '47%',
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  tileBest: {
    backgroundColor: tokens.colors.accentSoft,
  },
  tileBook: {
    color: tokens.colors.textDim,
    flexShrink: 1,
    fontSize: 12,
    paddingRight: tokens.spacing.sm,
  },
  tileValue: {
    color: tokens.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  tileValueBest: {
    color: tokens.colors.accent,
  },
  valueBadge: {
    alignItems: 'center',
    backgroundColor: tokens.colors.accentSoft,
    borderRadius: tokens.radius.sm,
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 3,
  },
  valueBadgeText: {
    color: tokens.colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
});
