// File: src/modules/leagues/quotes/components/Breadcrumbs.tsx
// Descrizione: Breadcrumbs navigabili per il flusso Quote.
// Responsabilità: Mostrare lo stato del wizard e permettere il reset a step precedenti.
// Utilizzo: <Breadcrumbs items={...} onPress={...} />

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import { tokens } from '../constants/tokens';
import type { QuotesStep } from '../hooks/useQuotesFlow';
import type { QuoteI18nKey } from '../i18n/keys';
import { lq } from '../i18n/register';

export type BreadcrumbItem = {
  key: string;
  labelKey: QuoteI18nKey;
  toStep: QuotesStep;
  disabled?: boolean;
};

const styles = StyleSheet.create({
  divider: { color: tokens.colors.textMuted, marginHorizontal: tokens.spacing.sm },
  row: { alignItems: 'center', flexDirection: 'row' },
  text: { color: tokens.colors.text, fontSize: 12 },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.lg,
  },
});

export function Breadcrumbs({
  items,
  onPress,
}: {
  items: BreadcrumbItem[];
  onPress: (s: BreadcrumbItem['toStep']) => void;
}) {
  return (
    <View style={styles.wrap}>
      {items.map((b, idx) => (
        <View key={`${b.key}-${idx}`} style={styles.row}>
          <TouchableRipple
            disabled={Boolean(b.disabled)}
            accessibilityRole="button"
            accessibilityState={{ disabled: Boolean(b.disabled) }}
            accessibilityLabel={lq(b.labelKey, b.labelKey)}
            onPress={() => onPress(b.toStep)}
          >
            <Text style={[styles.text, b.disabled && { color: tokens.colors.textMuted }]}>
              {lq(b.labelKey, b.labelKey)}
            </Text>
          </TouchableRipple>
          {idx < items.length - 1 && <Text style={styles.divider}>{'>'}</Text>}
        </View>
      ))}
    </View>
  );
}
