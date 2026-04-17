/* eslint-disable react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { WINAI_OUTCOME_FILTERS } from '../constants';
import { hw } from '../i18n/register';
import type { WinAiOutcomeFilter } from '../services/schemas';

type OutcomeFilterBarProps = {
  value: WinAiOutcomeFilter;
  onChange: (value: WinAiOutcomeFilter) => void;
};

export function OutcomeFilterBar({ value, onChange }: OutcomeFilterBarProps): React.ReactElement {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        pill: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        root: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.md,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.root}>
      {WINAI_OUTCOME_FILTERS.map((filter) => {
        const active = filter === value;
        return (
          <Pressable
            key={filter}
            accessibilityRole="button"
            onPress={() => onChange(filter)}
            style={[
              styles.pill,
              {
                backgroundColor: active ? theme.colors.accentSoft : theme.colors.glassOverlay,
              },
            ]}
            testID={`winai-filter-${filter}`}
          >
            <AppText variant="caption">{hw(`filter.${filter}`, filter)}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
