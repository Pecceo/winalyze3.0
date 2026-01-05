// File: src/modules/leagues/matchday/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per il modulo leagues/matchday.
// Responsabilità: Mostrare un indicatore di caricamento con messaggio coerente.
// Utilizzo: <LoadingState message={t('leagues.matchday.loading')} />

// Import librerie e risorse
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../constants/tokens';
import { md } from '../i18n/register';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = md('loading', 'Caricamento partite...'),
}: LoadingStateProps) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <SkeletonMatchList />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

type RNDimensionValue = number | `${number}%`;

function Bar({ w, h, r = 8 }: { w: RNDimensionValue; h: number; r?: number }) {
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: r,
        backgroundColor: tokens.colors.surfaceLight,
      }}
    />
  );
}

function SkeletonCard() {
  return (
    <View style={ui.card}>
      <Bar w={60} h={4} r={4} />
      <View style={ui.row}>
        <View style={ui.col}>
          <View style={ui.teamRow}>
            <Bar w={24} h={24} r={12} />
            <Bar w={140} h={14} r={6} />
          </View>
          <View style={ui.teamRow}>
            <Bar w={24} h={24} r={12} />
            <Bar w={120} h={14} r={6} />
          </View>
        </View>
        <Bar w={48} h={16} r={6} />
      </View>
    </View>
  );
}

function SkeletonMatchList() {
  return (
    <View style={ui.container}>
      <View style={ui.header}>
        <Bar w={120} h={16} r={8} />
      </View>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />

      <View style={ui.header}>
        <Bar w={100} h={16} r={8} />
      </View>
      <SkeletonCard />
      <SkeletonCard />
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textSecondary, marginTop: tokens.spacing.md, textAlign: 'center' },
  container: { paddingVertical: tokens.spacing.md },
});

const ui = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginHorizontal: tokens.spacing.md,
    marginTop: tokens.spacing.xs,
    padding: tokens.spacing.sm,
  },
  col: { flex: 1 },
  container: { paddingBottom: tokens.spacing.md },
  header: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surface,
    borderBottomColor: tokens.colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: tokens.spacing.xs,
  },
  teamRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    paddingVertical: 6,
  },
});
