import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { LeagueBackground } from '@/app-lib/league/LeagueBackground';

export default function LeagueIndex() {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        subtitle: {
          color: theme.colors.textSecondary,
          fontSize: theme.fontSizes.sm,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.sectionTitle.fontFamily,
          fontSize: theme.fontSizes['2xl'],
          textAlign: 'center',
        },
      }),
    [theme],
  );

  return (
    <LeagueBackground>
      <View style={styles.root}>
        <Text style={styles.title}>Leghe</Text>
        <Text style={styles.subtitle}>
          Seleziona una lega dalla Home per vedere i dettagli.
        </Text>
      </View>
    </LeagueBackground>
  );
}
