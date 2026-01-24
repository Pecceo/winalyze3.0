// File: src/modules/player/synopsis/components/StatsCards.tsx
// Descrizione: Griglia di card statistiche sintetiche (partite, minuti, rating, gol, assist, cartellini).
// Responsabilità: Presentazione semplice, nessuna logica.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { useAppTheme } from '@/core/theme';

// ui import moved above per lint rules

export type StatCard = { key: string; label: string; value: string };

export function StatsCards({ cards }: { cards: StatCard[] }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      padding: theme.spacing.lg,
    },
    center: { alignItems: 'center' },
    grid: { gap: theme.spacing.md },
    label: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.header.fontFamily,
      fontSize: theme.fontSizes['2xl'],
    },
  });
  return (
    <Animated.View style={styles.grid} entering={FadeIn.duration(180)}>
      {cards.map((card, idx) => (
        <Animated.View
          key={card.key}
          style={styles.card}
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
