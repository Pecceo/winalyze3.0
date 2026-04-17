/* eslint-disable react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import type { WinAiBettingStrategy } from '../services/schemas';

type StrategyToggleProps = {
  value: WinAiBettingStrategy;
  onChange: (value: WinAiBettingStrategy) => void;
};

const OPTIONS: WinAiBettingStrategy[] = ['macchiavelli', 'kelly_prudente'];

export function StrategyToggle({ value, onChange }: StrategyToggleProps): React.ReactElement {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        tab: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          flex: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.root}>
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => onChange(option)}
            style={[
              styles.tab,
              {
                backgroundColor: selected ? theme.colors.accentSoft : theme.colors.glassOverlay,
              },
            ]}
            testID={`winai-strategy-${option}`}
          >
            <AppText variant="label">
              {hw(
                `strategy.${option}`,
                option === 'macchiavelli' ? 'Macchiavelli' : 'Kelly prudente',
              )}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
