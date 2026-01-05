// File: src/modules/match/completed/formations/components/SubstitutionsList.tsx
// Descrizione: Lista sostituzioni con righe formattate

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
// Import componenti/moduli interni
import { tokens } from '../constants/ui';
import type { SubstitutionItem } from '../hooks/useMatchSubstitutions';
import { mf } from '../i18n/register';

import { SubstitutionRow } from './SubstitutionRow';

export function SubstitutionsList({
  items,
  team,
}: {
  items: SubstitutionItem[];
  team: 'home' | 'away';
}) {
  if (!items || items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>
          {mf('subs.empty', 'Nessuna sostituzione disponibile')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {items.map((e) => (
        <SubstitutionRow
          key={
            e.id !== undefined
              ? String(e.id)
              : `${String(e.minute)}-${e.player?.display_name ?? ''}-${e.related_player?.display_name ?? ''}`
          }
          minute={e.minute}
          playerIn={e.player ?? null}
          playerOut={e.related_player ?? null}
          {...(e.goalsAfterSub !== undefined ? { goalsAfterSub: e.goalsAfterSub } : {})}
          team={team}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: tokens.colors.bg, padding: tokens.spacing.lg },
  empty: {
    alignItems: 'center',
    backgroundColor: tokens.colors.bg,
    justifyContent: 'center',
    padding: tokens.spacing.lg,
  },
  emptyText: { color: tokens.colors.textSecondary },
});
