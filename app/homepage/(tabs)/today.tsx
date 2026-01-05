// Route: Homepage > Today (ex Matches)
// Scopo: Thin route che applica il feature flag e delega alla screen del modulo.
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { isMatchesEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { Text as AppText, useAppTheme } from '@/src/core/theme';
import { TodayScreen } from '@/src/modules/homepage/today';

export default function TodayRoute(): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        center: {
          alignItems: 'center',
          backgroundColor: theme.colors.transparent,
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.lg,
        },
      }),
    [theme],
  );

  if (!isMatchesEnabled()) {
    return (
      <View style={styles.center}>
        <AppText variant="body">{t('matches.disabled', 'Funzione temporaneamente disabilitata')}</AppText>
      </View>
    );
  }
  return <TodayScreen />;
}
