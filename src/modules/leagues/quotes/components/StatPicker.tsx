// File: src/modules/leagues/quotes/components/StatPicker.tsx
// Descrizione: Scelta statistica.
// Responsabilità: Emettere onPick con la statistica selezionata.
// Utilizzo: <StatPicker items={...} onPick={...} />

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import type { QuotesStatKey } from '../constants/domain';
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

const STAT_FALLBACKS: Record<QuotesStatKey, string> = {
  tiri: 'Tiri',
  tiriInPorta: 'Tiri in Porta',
  falliCommessi: 'Falli Commessi',
  falliSubiti: 'Falli Subiti',
  cartellini: 'Cartellini',
  fuorigioco: 'Fuorigioco',
  parate: 'Parate',
  contrasti: 'Contrasti',
  falli: 'Falli',
  calciDAngolo: "Calci d'Angolo",
};

export function StatPicker({
  items,
  onPick,
}: {
  items: QuotesStatKey[];
  onPick: (s: QuotesStatKey) => void;
}) {
  return (
    <View style={styles.list}>
      {items.map((s) => {
        const label = lq(`stats.${s}`, STAT_FALLBACKS[s] ?? s);
        return (
          <View key={s} style={styles.card}>
            <TouchableRipple
              style={styles.center}
              onPress={() => onPick(s)}
              accessibilityRole="button"
              accessibilityLabel={label}
              testID={`stat-${s}`}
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
