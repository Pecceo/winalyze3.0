// File: src/modules/homepage/home/components/RecentSearchesList.tsx
// Lista ricerche recenti, mostrata al focus della search bar.

import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { List, TouchableRipple } from 'react-native-paper';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { VirtualList } from '@/src/shared/list/VirtualList';

interface Props {
  items: string[];
  onPressItem: (q: string) => void;
  onClearAll?: () => void;
  headerLabel?: string;
  clearLabel?: string;
}

export const RecentSearchesList = memo(function RecentSearchesList({
  items,
  onPressItem,
  onClearAll,
  headerLabel,
  clearLabel,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      clearLabel: TextStyle;
      clearWrap: ViewStyle;
      header: ViewStyle;
      headerText: TextStyle;
      item: ViewStyle;
      sep: ViewStyle;
      text: TextStyle;
    } = {
      clearLabel: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      clearWrap: {
        borderRadius: theme.radius.md,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      header: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.md,
        paddingTop: theme.spacing.md,
      },
      headerText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      item: { padding: theme.spacing.md },
      sep: { borderBottomColor: theme.colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
      text: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
    };

    return next;
  }, [theme]);

  if (!items || items.length === 0) return null;

  const header =
    headerLabel || onClearAll ? (
      <View style={styles.header}>
        <AppText style={styles.headerText}>{headerLabel ?? ''}</AppText>
        {onClearAll ? (
          <TouchableRipple
            onPress={onClearAll}
            style={styles.clearWrap}
            borderless
            accessibilityRole="button"
            accessibilityLabel={clearLabel ?? 'Clear all'}
          >
            <AppText style={styles.clearLabel}>{clearLabel ?? 'Clear all'}</AppText>
          </TouchableRipple>
        ) : null}
      </View>
    ) : null;

  return (
    <VirtualList
      data={items}
      keyExtractor={(q: string, idx: number) => `${q}-${idx}`}
      estimatedItemSize={48}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      renderItem={({ item }: { item: string }) => (
        <List.Item
          title={item}
          titleStyle={styles.text}
          onPress={() => onPressItem(item)}
          style={styles.item}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.sep} />}
      showsVerticalScrollIndicator={false}
    />
  );
});
