// File: src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx
// Descrizione: Intestazione del testa a testa con bilancio, pallini, strisce e filtro campo.
// Responsabilità: Rendere leggibile a colpo d'occhio lo stato della sfida. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views.

import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { H2HTeamIdentity } from '../types/domain';
import type { H2HSummary, ResultDot, Streak } from '../utils/summary';

export type H2HHeaderCardProps = {
  summary: H2HSummary;
  onlyUpcomingVenue: boolean;
  onToggleVenue: (value: boolean) => void;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

export function H2HHeaderCard({
  summary,
  onlyUpcomingVenue,
  onToggleVenue,
  homeTeam,
  awayTeam,
}: H2HHeaderCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.md,
          marginBottom: theme.spacing.lg,
          padding: theme.spacing.md,
        },
        balanceRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
        teamName: { color: theme.colors.textSecondary, flexShrink: 1 },
        balance: { color: theme.colors.textPrimary },
        dotsRow: {
          flexDirection: 'row',
          justifyContent: 'center',
          marginBottom: theme.spacing.sm,
        },
        dot: {
          alignItems: 'center',
          borderRadius: theme.radius.pill,
          height: 20,
          justifyContent: 'center',
          marginHorizontal: 2,
          width: 20,
        },
        dotText: { color: theme.colors.white },
        meta: { color: theme.colors.textMuted, textAlign: 'center' },
        streaks: { marginTop: theme.spacing.xs },
        venueRow: { flexDirection: 'row', marginTop: theme.spacing.sm },
        venueButton: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
          flex: 1,
          paddingVertical: theme.spacing.xs,
        },
        venueButtonActive: { backgroundColor: theme.colors.accentSoft },
        venueText: { color: theme.colors.textSecondary, textAlign: 'center' },
      }) as const,
    [theme],
  );

  const dotColour = (dot: ResultDot): string => {
    if (dot === 'W') return theme.colors.success;
    if (dot === 'L') return theme.colors.danger;
    return theme.colors.textMuted;
  };

  const streakLabel = (streak: Streak): string => {
    if (streak.kind === 'homeWins') {
      return mh('streaks.homeWins', '{{team}} viene da {{count}} vittorie di fila', {
        team: homeTeam.name,
        count: streak.length,
      });
    }
    if (streak.kind === 'awayWins') {
      return mh('streaks.awayWins', '{{team}} viene da {{count}} vittorie di fila', {
        team: awayTeam.name,
        count: streak.length,
      });
    }
    if (streak.kind === 'homeUnbeaten') {
      return mh('streaks.homeUnbeaten', '{{team}} non perde da {{count}} sfide', {
        team: homeTeam.name,
        count: streak.length,
      });
    }
    return mh('streaks.noDraw', 'Non pareggiano da {{count}} sfide', { count: streak.length });
  };

  const { balance } = summary;

  return (
    <View style={styles.root} testID="headtohead.header">
      <View style={styles.balanceRow}>
        <Text style={styles.teamName} numberOfLines={1}>
          {homeTeam.name}
        </Text>
        <Text style={styles.balance}>
          {`${balance.homeWins}-${balance.draws}-${balance.awayWins}`}
        </Text>
        <Text style={styles.teamName} numberOfLines={1}>
          {awayTeam.name}
        </Text>
      </View>

      <View style={styles.dotsRow}>
        {summary.timeline.map((dot, index) => (
          <View
            key={`${dot}-${index}`}
            style={[styles.dot, { backgroundColor: dotColour(dot) }]}
            testID={`headtohead.header.dot.${index}`}
          >
            <Text style={styles.dotText}>{dot}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.meta}>
        {`${mh('header.meetings', '{{count}} sfide', { count: balance.meetings })} · ${mh(
          'header.seasons',
          '{{count}} stagioni',
          { count: balance.seasons },
        )}`}
      </Text>

      {summary.continuityIndex !== null ? (
        <Text style={styles.meta} testID="headtohead.header.continuity">
          {`${mh('header.continuity', 'Continuità rose')} ${Math.round(
            summary.continuityIndex * 100,
          )}%`}
        </Text>
      ) : null}

      {summary.streaks.length > 0 ? (
        <View style={styles.streaks} testID="headtohead.header.streaks">
          {summary.streaks.map((streak) => (
            <Text
              key={streak.kind}
              style={styles.meta}
              testID={`headtohead.header.streak.${streak.kind}`}
            >
              {streakLabel(streak)}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={styles.venueRow}>
        <Pressable
          onPress={() => onToggleVenue(false)}
          style={[styles.venueButton, !onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.all"
        >
          <Text style={styles.venueText}>{mh('header.venueAll', 'Tutte')}</Text>
        </Pressable>
        <Pressable
          onPress={() => onToggleVenue(true)}
          style={[styles.venueButton, onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.this"
        >
          <Text style={styles.venueText}>{mh('header.venueThis', 'Solo qui')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
