// File: src/modules/leagues/quotes/components/BookmakersList.tsx
// Descrizione: Lista dei bookmakers con quota/linea corrente.
// Responsabilità: Visualizzare lista in ordine già calcolato.
// Utilizzo: <BookmakersList items={...} />

// Core
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Shared
import { VirtualList } from '@/shared/list/VirtualList';

// Constants
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

const styles = StyleSheet.create({
  bestBadge: {
    backgroundColor: tokens.colors.highlight,
    borderRadius: tokens.radius.sm,
    marginBottom: tokens.spacing.xs,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  bestBadgeText: {
    color: tokens.colors.background,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginBottom: tokens.spacing.sm,
    padding: tokens.spacing.lg,
  },
  text: { color: tokens.colors.text },
});

type BookmakerListItem = {
  id: string;
  name: string;
  currentLine?: number | null;
  currentOdd?: number;
  isBest?: boolean;
};

export function BookmakersList({ items }: { items: Array<BookmakerListItem> }) {
  const bookmakerPrefix = lq('a11y.bookmakerPrefix', 'Bookmaker');
  const linePrefix = lq('a11y.linePrefix', 'Linea');
  const oddPrefix = lq('a11y.oddPrefix', 'Quota');

  return (
    <VirtualList
      data={items}
      keyExtractor={(bk) => String(bk.id)}
      estimatedItemSize={64}
      renderItem={({ item: bk }) => {
        const labelParts = [`${bookmakerPrefix} ${bk.name}`];
        if (bk.currentLine !== null && bk.currentLine !== undefined) {
          labelParts.push(`${linePrefix} ${bk.currentLine}`);
        }
        if (bk.currentOdd !== null && bk.currentOdd !== undefined) {
          labelParts.push(`${oddPrefix} ${bk.currentOdd}`);
        }
        if (bk.isBest) {
          labelParts.unshift(lq('a11y.bestBookmakerPrefix', 'Miglior bookmaker'));
        }
        const accessibilityLabel = labelParts.join(', ');
        return (
          <View accessible accessibilityLabel={accessibilityLabel} style={styles.card}>
            {bk.isBest ? (
              <View style={styles.bestBadge}>
                <Text style={styles.bestBadgeText}>
                  {lq('bestBookmakerBadge', 'Miglior quota')}
                </Text>
              </View>
            ) : null}
            <Text style={styles.text} testID={`bookmaker-${bk.id}`}>
              {bk.name}{' '}
              {bk.currentLine !== null && bk.currentLine !== undefined
                ? `(${lq('label.linea', 'Linea')} ${bk.currentLine})`
                : ''}{' '}
              — {bk.currentOdd ?? ''}
            </Text>
          </View>
        );
      }}
    />
  );
}
