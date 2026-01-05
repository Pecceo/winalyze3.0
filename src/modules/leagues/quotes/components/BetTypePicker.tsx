// File: src/modules/leagues/quotes/components/BetTypePicker.tsx
// Descrizione: Scelta tipo di scommessa.
// Responsabilità: Emettere onPick con il tipo selezionato.
// Utilizzo: <BetTypePicker onPick={...} />

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { QUOTES_BET_TYPES, type BetType } from '../constants/domain';
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginBottom: tokens.spacing.sm,
    padding: tokens.spacing.xl,
  },
  center: { alignItems: 'center' },
  list: { gap: tokens.spacing.md },
  text: { color: tokens.colors.text },
});

export function BetTypePicker({ onPick }: { onPick: (b: BetType) => void }) {
  return (
    <View style={styles.list}>
      {QUOTES_BET_TYPES.map((bt) => {
        const labelKey = bt === '1X2' ? 'betTypes.1x2' : 'betTypes.underOver';
        const label = lq(labelKey, bt);
        return (
          <View key={bt} style={styles.card}>
            <TouchableRipple
              accessibilityRole="button"
              accessibilityLabel={label}
              style={styles.center}
              onPress={() => onPick(bt)}
            >
              <View style={styles.center}>
                <Text style={styles.text}>{label}</Text>
              </View>
            </TouchableRipple>
          </View>
        );
      })}
    </View>
  );
}
