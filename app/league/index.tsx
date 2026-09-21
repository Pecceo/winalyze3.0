import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';

import { LeagueBackground } from '@/app-lib/league/LeagueBackground';
import { Text, useAppTheme } from '@/core/theme';
import { leagueDetailHref } from '@/shared/navigation/detailRoutes';

type LeagueEntryParams = { id?: string | string[] };

function firstParam(value?: string | string[]): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  const normalized = candidate?.trim();
  return normalized ? normalized : null;
}

export default function LeagueIndex() {
  const { id } = useLocalSearchParams<LeagueEntryParams>();
  const leagueId = firstParam(id);
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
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
      }) as const,
    [theme],
  );

  if (leagueId) {
    return <Redirect href={leagueDetailHref(leagueId)} />;
  }

  return (
    <LeagueBackground>
      <View style={styles.root}>
        <Text style={styles.title}>Leghe</Text>
        <Text style={styles.subtitle}>Seleziona una lega dalla Home per vedere i dettagli.</Text>
      </View>
    </LeagueBackground>
  );
}
