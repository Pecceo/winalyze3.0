// File: src/modules/match/completed/formations/components/SubstitutionRow.tsx
// Descrizione: Riga singola per una sostituzione mostrando in/out e badge gol

// Import librerie di base
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { EventIcon } from '@/shared/components/EventIcon';

import type { PlayerEventIcon } from '../utils/formation';

export function SubstitutionRow({
  minute,
  playerIn,
  playerOut,
  ratingIn,
  iconsIn,
}: {
  minute: string | number;
  playerIn?: { display_name?: string | null; jersey?: string | number | null } | null;
  playerOut?: { display_name?: string | null; jersey?: string | number | null } | null;
  ratingIn?: number | null;
  iconsIn?: PlayerEventIcon[];
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        col: { alignItems: 'center', flex: 1, flexDirection: 'row' },
        content: { flex: 1 },
        iconRow: { flexDirection: 'row', gap: 6, marginLeft: theme.spacing.xs, marginTop: 1 },
        inRow: {
          alignItems: 'center',
          flexDirection: 'row',
          flex: 1,
        },
        arrow: { marginRight: theme.spacing.xs },
        minute: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          minWidth: theme.spacing['6xl'],
        },
        name: {
          color: theme.colors.textPrimary,
          flexShrink: 1,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        nameIn: { flexShrink: 1, marginRight: theme.spacing.xs },
        nameOut: { flexShrink: 1, marginRight: theme.spacing.xs },
        rating: {
          color: theme.colors.textSecondary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          marginLeft: 'auto',
        },
        overflowCount: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginLeft: 4,
        },
        related: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
          marginTop: 4,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
      }) as const,
    [theme],
  );

  const ratingValue = Number(ratingIn);
  const ratingLabel =
    Number.isFinite(ratingValue) && ratingValue > 0 ? ratingValue.toFixed(1) : '—';

  const renderEventIcons = (items?: PlayerEventIcon[]) => {
    if (!items || items.length === 0) return null;
    const visible = items.slice(0, 2);
    const extra = items.length - visible.length;
    return (
      <View style={styles.iconRow}>
        {visible.map((item, index) => (
          <EventIcon key={`event-${item.typeId}-${index}`} typeId={item.typeId} size="medium" />
        ))}
        {extra > 0 ? <Text style={styles.overflowCount}>+{extra}</Text> : null}
      </View>
    );
  };
  return (
    <View style={styles.row}>
      <Text style={styles.minute}>
        {String(minute)}
        {"'"}
      </Text>
      <View style={styles.col}>
        <View style={styles.content}>
          <View style={styles.inRow}>
            <View style={styles.arrow}>
              <ArrowUp size={16} color={theme.colors.accent} />
            </View>
            <Text style={[styles.name, styles.nameIn]} numberOfLines={1}>
              {playerIn?.display_name ?? t('common.unknown')}
            </Text>
            <Text
              style={styles.rating}
              accessibilityLabel={`${t('match.formations.modal.stats.rating', 'Valutazione')}: ${ratingLabel}`}
              testID="match-formations-substitution-rating"
            >
              {ratingLabel}
            </Text>
            {renderEventIcons(iconsIn)}
          </View>
          <View style={styles.inRow}>
            <View style={styles.arrow}>
              <ArrowDown size={16} color={theme.colors.danger} />
            </View>
            <Text style={[styles.related, styles.nameOut]} numberOfLines={1}>
              {playerOut?.display_name ?? t('common.unknown')}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
