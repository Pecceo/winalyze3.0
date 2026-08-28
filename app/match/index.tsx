import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { matchDetailHref } from '@/shared/navigation/detailRoutes';

type MatchEntryParams = {
  awayLeagueId?: string | string[];
  awaySeasonId?: string | string[];
  awayTeamId?: string | string[];
  homeLeagueId?: string | string[];
  homeSeasonId?: string | string[];
  homeTeamId?: string | string[];
  id?: string | string[];
  returnTo?: string | string[];
  target?: string | string[];
};

function firstParam(value?: string | string[]): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  const normalized = candidate?.trim();
  return normalized ? normalized : null;
}

export default function MatchIndex() {
  const raw = useLocalSearchParams<MatchEntryParams>();
  const target = firstParam(raw.target);
  const matchId = firstParam(raw.id);
  const returnTo = firstParam(raw.returnTo) ?? undefined;
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        root: {
          alignItems: 'center',
          backgroundColor: theme.colors.background,
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        subtitle: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.sm,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xl,
          textAlign: 'center',
        },
      }) as const,
    [theme],
  );

  if (matchId && (target === 'compare' || target === 'events')) {
    const detailOptions = returnTo
      ? { returnTo, status: target === 'events' ? 'FT' : 'NS' }
      : { status: target === 'events' ? 'FT' : 'NS' };
    return (
      <Redirect
        href={matchDetailHref(matchId, detailOptions)}
      />
    );
  }

  const homeTeamId = firstParam(raw.homeTeamId);
  const awayTeamId = firstParam(raw.awayTeamId);
  const homeLeagueId = firstParam(raw.homeLeagueId);
  const awayLeagueId = firstParam(raw.awayLeagueId);
  if (target === 'comparison' && homeTeamId && awayTeamId && homeLeagueId && awayLeagueId) {
    return (
      <Redirect
        href={{
          pathname: '/match/comparison',
          params: {
            awayLeagueId,
            awaySeasonId: firstParam(raw.awaySeasonId) ?? undefined,
            awayTeamId,
            homeLeagueId,
            homeSeasonId: firstParam(raw.homeSeasonId) ?? undefined,
            homeTeamId,
          },
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Match</Text>
      <Text style={styles.subtitle}>Seleziona un match dalla Home o da una lega.</Text>
    </View>
  );
}
