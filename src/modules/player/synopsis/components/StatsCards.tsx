// File: src/modules/player/synopsis/components/StatsCards.tsx
// Descrizione: Griglia di card statistiche sintetiche (partite, minuti, rating, gol, assist, cartellini).
// Responsabilità: Presentazione semplice, nessuna logica.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { colors, spacing, shadows } from '../constants/ui';

// ui import moved above per lint rules

export type StatCard = { key: string; label: string; value: string };

export function StatsCards({ cards }: { cards: StatCard[] }) {
  return (
    <Animated.View style={styles.grid} entering={FadeIn.duration(180)}>
      {cards.map((card, idx) => (
        <Animated.View
          key={card.key}
          style={[styles.card, shadows.base]}
          entering={FadeInDown.duration(220).delay(idx * 40)}
        >
          <View style={styles.center}>
            <Text style={styles.value}>{card.value}</Text>
            <Text style={styles.label}>{card.label}</Text>
          </View>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg, borderRadius: 12, padding: spacing.lg },
  center: { alignItems: 'center' },
  grid: { gap: spacing.md },
  label: { color: colors.accent, fontSize: 12, fontWeight: '500', textAlign: 'center' },
  value: { color: colors.text, fontSize: 24, fontWeight: 'bold' },
});
