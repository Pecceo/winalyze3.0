// File: src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx
// Descrizione: Intestazione del testa a testa con bilancio, pallini, chip e filtro campo.
// Responsabilità: Rendere leggibile a colpo d'occhio lo stato della sfida. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import type { H2HTeamIdentity } from '../types/domain';
import type { H2HSummary, ResultDot, Streak } from '../utils/summary';

import { TeamLogo } from './TeamLogo';

export type H2HHeaderCardProps = {
  summary: H2HSummary;
  onlyUpcomingVenue: boolean;
  onToggleVenue: (value: boolean) => void;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

const LOGO_SIZE = 40;
const DOT_SIZE = 24;
const BAR_HEIGHT = 8;

export function H2HHeaderCard({
  summary,
  onlyUpcomingVenue,
  onToggleVenue,
  homeTeam,
  awayTeam,
}: H2HHeaderCardProps) {
  const theme = useAppTheme();

  // StyleSheet.create resta fuori da useMemo: react-native/no-unused-styles risolve il
  // nome della stylesheet da node.parent.id, che un useMemo(() => StyleSheet.create(...))
  // non espone (l'arrow function non ha .id), e marcherebbe ogni stile come inutilizzato.
  const styles = StyleSheet.create({
    balance: { alignItems: 'flex-end', flexDirection: 'row', gap: theme.spacing.lg },
    balanceBar: {
      borderRadius: BAR_HEIGHT / 2,
      flexDirection: 'row',
      height: BAR_HEIGHT,
      marginBottom: theme.spacing.md,
      overflow: 'hidden',
    },
    balanceCell: { alignItems: 'center' },
    balanceLabel: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
    },
    balanceValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xl },
    barSegment: { height: '100%' },
    chip: {
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    chipText: { fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
    confrontRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
    },
    dot: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      height: DOT_SIZE,
      justifyContent: 'center',
      width: DOT_SIZE,
    },
    dotText: { fontFamily: theme.fonts.bold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    dotsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: theme.spacing.sm,
    },
    root: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    side: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.sm },
    sideEnd: { justifyContent: 'flex-end' },
    teamName: { color: theme.colors.textPrimary, flexShrink: 1, fontSize: theme.fontSizes.sm },
    venueButton: {
      borderColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      borderWidth: 1,
      flex: 1,
      paddingVertical: theme.spacing.xs,
    },
    venueButtonActive: { borderColor: theme.colors.accent },
    venueRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
    venueText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, textAlign: 'center' },
    venueTextActive: { color: theme.colors.accent },
  });

  const dotColour = (dot: ResultDot): string => {
    if (dot === 'W') return theme.colors.success;
    if (dot === 'L') return theme.colors.danger;
    return theme.colors.textMuted;
  };

  const dotLetter = (dot: ResultDot): string => {
    if (dot === 'W') return mh('header.dot.win', 'V');
    if (dot === 'L') return mh('header.dot.loss', 'S');
    return mh('header.dot.draw', 'P');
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

  const segments = [
    { key: 'home', count: balance.homeWins, color: theme.colors.success },
    { key: 'draws', count: balance.draws, color: theme.colors.textMuted },
    { key: 'away', count: balance.awayWins, color: theme.colors.danger },
  ].filter((segment) => segment.count > 0);

  const chips: { key: string; text: string; color: string }[] = [
    {
      key: 'sample',
      color: theme.colors.info,
      text: `${mh('header.meetings', '{{count}} sfide', { count: balance.meetings })} · ${mh('header.seasons', '{{count}} stagioni', { count: balance.seasons })}`,
    },
  ];

  if (summary.continuityIndex !== null) {
    chips.push({
      key: 'continuity',
      color: theme.colors.accent,
      text: mh('header.continuityChip', 'Rose ancora attuali {{value}}%', {
        value: Math.round(summary.continuityIndex * 100),
      }),
    });
  }

  for (const streak of summary.streaks) {
    chips.push({
      key: `streak.${streak.kind}`,
      color: theme.colors.textSecondary,
      text: streakLabel(streak),
    });
  }

  // Divise solo al render: la chip continuità e le chip di striscia devono restare
  // identificabili con i loro testID storici, non con quello generico headtohead.header.chip.*.
  const metaChips = chips.filter((chip) => !chip.key.startsWith('streak.'));
  const streakChips = chips.filter((chip) => chip.key.startsWith('streak.'));

  return (
    <View style={styles.root} testID="headtohead.header">
      <View style={styles.confrontRow}>
        <View style={styles.side}>
          <TeamLogo team={homeTeam} size={LOGO_SIZE} testID="headtohead.header.logo.home" />
          <Text style={styles.teamName} numberOfLines={1}>
            {homeTeam.name}
          </Text>
        </View>

        <View style={styles.balance}>
          <View style={styles.balanceCell}>
            <Text
              style={[styles.balanceValue, { color: theme.colors.success }]}
              testID="headtohead.header.wins.home"
            >
              {balance.homeWins}
            </Text>
            <Text style={styles.balanceLabel}>{mh('header.wins', 'vittorie')}</Text>
          </View>
          <View style={styles.balanceCell}>
            <Text
              style={[styles.balanceValue, { color: theme.colors.textMuted }]}
              testID="headtohead.header.draws"
            >
              {balance.draws}
            </Text>
            <Text style={styles.balanceLabel}>{mh('header.draws', 'pari')}</Text>
          </View>
          <View style={styles.balanceCell}>
            <Text
              style={[styles.balanceValue, { color: theme.colors.danger }]}
              testID="headtohead.header.wins.away"
            >
              {balance.awayWins}
            </Text>
            <Text style={styles.balanceLabel}>{mh('header.wins', 'vittorie')}</Text>
          </View>
        </View>

        <View style={[styles.side, styles.sideEnd]}>
          <Text style={styles.teamName} numberOfLines={1}>
            {awayTeam.name}
          </Text>
          <TeamLogo team={awayTeam} size={LOGO_SIZE} testID="headtohead.header.logo.away" />
        </View>
      </View>

      {segments.length > 0 ? (
        <View
          style={styles.balanceBar}
          testID="headtohead.header.balanceBar"
          accessibilityLabel={`${balance.homeWins} ${homeTeam.name}, ${balance.draws}, ${balance.awayWins} ${awayTeam.name}`}
        >
          {segments.map((segment) => (
            <View
              key={segment.key}
              style={[styles.barSegment, { backgroundColor: segment.color, flex: segment.count }]}
              testID={`headtohead.header.balanceBar.${segment.key}`}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.dotsRow}>
        {summary.timeline.map((dot, index) => (
          <View
            key={`${dot}-${index}`}
            style={[styles.dot, { backgroundColor: withAlpha(dotColour(dot), 0.18) }]}
            testID={`headtohead.header.dot.${index}`}
          >
            <Text style={[styles.dotText, { color: dotColour(dot) }]}>{dotLetter(dot)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.chipsRow}>
        {metaChips.map((chip) => (
          <View
            key={chip.key}
            style={[styles.chip, { backgroundColor: withAlpha(chip.color, 0.18) }]}
            testID={
              chip.key === 'continuity'
                ? 'headtohead.header.continuity'
                : `headtohead.header.chip.${chip.key}`
            }
          >
            <Text style={[styles.chipText, { color: chip.color }]}>{chip.text}</Text>
          </View>
        ))}
        {streakChips.length > 0 ? (
          <View style={styles.chipsRow} testID="headtohead.header.streaks">
            {streakChips.map((chip) => (
              <View
                key={chip.key}
                style={[styles.chip, { backgroundColor: withAlpha(chip.color, 0.18) }]}
                testID={`headtohead.header.${chip.key}`}
              >
                <Text style={[styles.chipText, { color: chip.color }]}>{chip.text}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.venueRow}>
        <Pressable
          onPress={() => onToggleVenue(false)}
          style={[styles.venueButton, !onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.all"
          accessibilityRole="button"
          accessibilityLabel={mh('header.venueAll', 'Tutte')}
          accessibilityState={{ selected: !onlyUpcomingVenue }}
        >
          <Text style={[styles.venueText, !onlyUpcomingVenue ? styles.venueTextActive : null]}>
            {mh('header.venueAll', 'Tutte')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onToggleVenue(true)}
          style={[styles.venueButton, onlyUpcomingVenue ? styles.venueButtonActive : null]}
          testID="headtohead.header.venue.this"
          accessibilityRole="button"
          accessibilityLabel={mh('header.venueThis', 'Solo in casa {{team}}', {
            team: homeTeam.name,
          })}
          accessibilityState={{ selected: onlyUpcomingVenue }}
        >
          <Text style={[styles.venueText, onlyUpcomingVenue ? styles.venueTextActive : null]}>
            {mh('header.venueThis', 'Solo in casa {{team}}', { team: homeTeam.name })}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
