import Slider from '@react-native-community/slider';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';

type Props = {
  value: number;
  maximumValue: number;
  onChange: (value: number) => void;
};

const MIN_MATCHES = 1;

function clampMatches(value: number, maximumValue: number) {
  return Math.min(maximumValue, Math.max(MIN_MATCHES, Math.round(value)));
}

export function MinimumMatchesFilter({ value, maximumValue, onChange }: Props) {
  const theme = useAppTheme();
  const safeMaximum = Math.max(MIN_MATCHES, Math.round(maximumValue));
  const committedValue = clampMatches(value, safeMaximum);
  const draftScope = `${committedValue}:${safeMaximum}`;
  const [draft, setDraft] = useState(() => ({ scope: draftScope, value: committedValue }));
  if (draft.scope !== draftScope) {
    setDraft({ scope: draftScope, value: committedValue });
  }
  const liveValue = draft.scope === draftScope ? draft.value : committedValue;

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      header: ViewStyle;
      label: TextStyle;
      slider: ViewStyle;
      value: TextStyle;
    } = {
      container: {
        marginBottom: theme.spacing.md,
      },
      header: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.xs,
      },
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      slider: {
        height: 32,
        width: '100%',
      },
      value: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
    };
    return next;
  }, [theme]);

  return (
    <View style={styles.container} testID="referee.minimumMatches">
      <View style={styles.header}>
        <Text style={styles.label}>{rf('filters.minimumMatches', 'Minimo partite giocate')}</Text>
        <Text style={styles.value} testID="referee.minimumMatches.value">
          {liveValue}
        </Text>
      </View>
      <Slider
        accessibilityLabel={rf('filters.minimumMatches', 'Minimo partite giocate')}
        maximumTrackTintColor={theme.colors.border}
        maximumValue={safeMaximum}
        minimumTrackTintColor={theme.colors.accent}
        minimumValue={MIN_MATCHES}
        onSlidingComplete={(next) => {
          const snapped = clampMatches(next, safeMaximum);
          setDraft({ scope: draftScope, value: snapped });
          if (snapped !== value) onChange(snapped);
        }}
        onValueChange={(next) =>
          setDraft({ scope: draftScope, value: clampMatches(next, safeMaximum) })
        }
        step={1}
        style={styles.slider}
        testID="referee.minimumMatches.slider"
        thumbTintColor={theme.colors.accent}
        value={liveValue}
      />
    </View>
  );
}
