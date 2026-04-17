/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import type { WinAiOutcomeFilter, WinAiValuebetRow } from '../services/schemas';

import { OutcomeFilterBar } from './OutcomeFilterBar';
import { ValuebetRow } from './ValuebetRow';

type ValuebetListProps = {
  items: WinAiValuebetRow[];
  totalMatching: number;
  outcomeFilter: WinAiOutcomeFilter;
  onFilterChange: (value: WinAiOutcomeFilter) => void;
  onLoadMore: () => void;
  loadingMore?: boolean;
  canLoadMore?: boolean;
};

export function ValuebetList({
  items,
  totalMatching,
  outcomeFilter,
  onFilterChange,
  onLoadMore,
  loadingMore = false,
  canLoadMore = false,
}: ValuebetListProps): React.ReactElement {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          padding: theme.spacing.xl,
        },
        cta: {
          alignItems: 'center',
          backgroundColor: theme.colors.glassOverlay,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          marginTop: theme.spacing.lg,
          opacity: loadingMore ? 0.6 : 1,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        stack: {
          gap: theme.spacing.md,
          marginTop: theme.spacing.lg,
        },
      }),
    [loadingMore, theme],
  );

  return (
    <View style={styles.card}>
      <AppText variant="sectionTitle">{hw('list.title', 'Archivio valuebet')}</AppText>
      <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.sm }}>
        {totalMatching} match
      </AppText>
      <OutcomeFilterBar value={outcomeFilter} onChange={onFilterChange} />

      {items.length === 0 ? (
        <View style={{ marginTop: theme.spacing.lg }}>
          <AppEmptyState
            title={hw('list.empty', 'Nessuna valuebet disponibile per questo filtro.')}
          />
        </View>
      ) : (
        <View style={styles.stack}>
          {items.map((row) => (
            <ValuebetRow key={row.id} row={row} />
          ))}
        </View>
      )}

      {canLoadMore ? (
        <Pressable
          accessibilityRole="button"
          disabled={loadingMore}
          onPress={onLoadMore}
          style={styles.cta}
          testID="winai-load-more"
        >
          <AppText variant="label">
            {loadingMore
              ? `${hw('list.loadMore', 'Carica altre valuebet')}...`
              : hw('list.loadMore', 'Carica altre valuebet')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
