/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { formatWinAiCompact } from '../services/display';

type WinAiBetTermsProps = {
  market: string;
  selection: string;
  total?: number | null;
};

export function WinAiBetTerms({
  market,
  selection,
  total = null,
}: WinAiBetTermsProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        chip: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        chipRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        shell: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderLeftColor: theme.colors.accent,
          borderLeftWidth: 3,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.shell}>
      <View>
        <AppText variant="caption">{hw('bet.market', 'Mercato')}</AppText>
        <AppText numberOfLines={2} variant="label">
          {market}
        </AppText>
      </View>

      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <AppText variant="caption">{`${hw('bet.selection', 'Esito')}: ${selection}`}</AppText>
        </View>
        {total !== null && total !== undefined ? (
          <View style={styles.chip}>
            <AppText variant="caption">
              {`${hw('bet.line', 'Linea')}: ${formatWinAiCompact(total, 1)}`}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}
