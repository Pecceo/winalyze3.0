/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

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
  const selectionLabel =
    total !== null && total !== undefined
      ? `${selection} ${formatWinAiCompact(total, 1)}`
      : selection;
  const styles = useMemo(
    () =>
      StyleSheet.create({
        copy: {
          flex: 1,
          minWidth: 0,
        },
        marketText: {
          color: theme.colors.textSecondary,
        },
        selectionText: {
          color: theme.colors.accent,
        },
        shell: {
          alignItems: 'center',
          flexDirection: 'row',
          minWidth: 0,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.shell}>
      <AppText
        adjustsFontSizeToFit
        minimumFontScale={0.72}
        numberOfLines={1}
        variant="caption"
        style={styles.copy}
      >
        <AppText variant="caption" style={styles.marketText}>
          {`${market}: `}
        </AppText>
        <AppText variant="caption" style={styles.selectionText}>
          {selectionLabel}
        </AppText>
      </AppText>
    </View>
  );
}
