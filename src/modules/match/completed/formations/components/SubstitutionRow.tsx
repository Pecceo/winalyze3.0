// File: src/modules/match/completed/formations/components/SubstitutionRow.tsx
// Descrizione: Riga singola per una sostituzione mostrando in/out e badge gol

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { t } from '@/core/i18n';

// Import stili o tema
import { tokens } from '../constants/ui';

export function SubstitutionRow({
  minute,
  playerIn,
  playerOut,
  goalsAfterSub,
  team,
}: {
  minute: string | number;
  playerIn?: { display_name?: string | null; jersey?: string | number | null } | null;
  playerOut?: { display_name?: string | null; jersey?: string | number | null } | null;
  goalsAfterSub?: number;
  team: 'home' | 'away';
}) {
  const bulletInStyle = team === 'home' ? styles.bulletHome : styles.bulletAway;
  return (
    <View style={styles.row}>
      <Text style={styles.minute}>
        {String(minute)}
        {"'"}
      </Text>
      <View style={styles.col}>
        <View style={[styles.bullet, bulletInStyle]} />
        <Text style={styles.name} numberOfLines={1}>
          {playerIn?.display_name ?? t('common.unknown')}
        </Text>
      </View>
      <View style={styles.col}>
        <View style={[styles.bullet, styles.bulletOut]} />
        <Text style={styles.name} numberOfLines={1}>
          {playerOut?.display_name ?? t('common.unknown')}
        </Text>
      </View>
      {goalsAfterSub ? <Text style={styles.badge}>+{goalsAfterSub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: tokens.colors.brand,
    borderRadius: 8,
    color: tokens.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bullet: { borderRadius: 6, height: 12, marginRight: 6, width: 12 },
  bulletAway: { backgroundColor: tokens.colors.away },
  bulletHome: { backgroundColor: tokens.colors.home },
  bulletOut: { backgroundColor: tokens.colors.muted },
  col: { alignItems: 'center', flex: 1, flexDirection: 'row' },
  minute: { color: tokens.colors.textSecondary, fontSize: 12, minWidth: 36 },
  name: { color: tokens.colors.textPrimary, flexShrink: 1 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
});
