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
        rail: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          padding: theme.spacing.xs,
        },
        tab: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.pill,
          flex: 1,
          justifyContent: 'center',
          minHeight: 40,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.rail}>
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
                backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
              },
            ]}
            testID={`winai-strategy-${option}`}
          >
            <AppText
              variant="label"
              style={{ color: selected ? theme.colors.accentContrast : theme.colors.textPrimary }}
            >
              {hw(
                `strategy.${option}`,
                option === 'macchiavelli' ? 'Puntata fissa' : 'Puntata a valore',
              )}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
