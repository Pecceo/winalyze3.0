// File: src/modules/match/completed/formations/components/SubstitutionsList.tsx
// Descrizione: Lista sostituzioni con righe formattate

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';

import type { SubstitutionItem } from '../hooks/useMatchSubstitutions';
import { mf } from '../i18n/register';

import { SubstitutionRow } from './SubstitutionRow';

export function SubstitutionsList({
  items,
  coachName,
}: {
  items: SubstitutionItem[];
  coachName?: string | null;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        coachBlock: { alignItems: 'flex-end', minWidth: 0 },
        coachLabel: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
        },
        coachName: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
          marginTop: 1,
        },
        container: {
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.transparent,
          borderRadius: theme.borderRadii.md,
          borderWidth: 0,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        divider: {
          backgroundColor: theme.colors.divider,
          height: 1,
          marginVertical: theme.spacing.sm,
        },
        empty: {
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: theme.spacing.md,
        },
        emptyText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
        header: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
        },
      }) as const,
    [theme],
  );
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{mf('subs.title', 'Sostituzioni')}</Text>
        <View style={styles.coachBlock}>
          <Text style={styles.coachLabel}>{mf('subs.coach.label', 'Allenatore')}</Text>
          <Text style={styles.coachName} numberOfLines={1} ellipsizeMode="tail">
            {coachName ? coachName : mf('subs.coach.unknown', 'Sconosciuto')}
          </Text>
        </View>
      </View>
      <View style={styles.divider} />
      {items && items.length > 0 ? (
        items.map((e) => (
          <SubstitutionRow
            key={
              e.id !== undefined
                ? String(e.id)
                : `${String(e.minute)}-${e.player?.display_name ?? ''}-${e.related_player?.display_name ?? ''}`
            }
            minute={e.minute}
            playerIn={e.player ?? null}
            playerOut={e.related_player ?? null}
            ratingIn={e.ratingIn ?? null}
            {...(e.iconsIn ? { iconsIn: e.iconsIn } : {})}
          />
        ))
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {mf('subs.empty', 'Nessuna sostituzione disponibile')}
          </Text>
        </View>
      )}
    </View>
  );
}
