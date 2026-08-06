// File: src/modules/match/upcoming/headtohead/components/MeetingRow.tsx
// Descrizione: Riga di una sfida nella lista, modellata su team/matches/MatchItem.
// Responsabilità: Mostrare loghi, esito colorato e punteggio nell'ordine in cui le squadre
// giocarono davvero, e navigare alla scheda partita al tocco. Nessuna logica di calcolo.
// Utilizzo: Renderizzata dalla lista sfide di entrambe le views.

import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import type { ConstantFamily } from '../types/constants';
import type { H2HTeamIdentity } from '../types/domain';
import { formatMeetingDate } from '../utils/format';
import type { OrientedMeeting } from '../utils/orient';
import type { ResultDot } from '../utils/summary';

import { TeamLogo } from './TeamLogo';

export type MeetingRowProps = {
  meeting: OrientedMeeting;
  family: ConstantFamily;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

const dash = (value: number | null): string => (value === null ? '—' : String(value));

export function MeetingRow({ meeting, family, homeTeam, awayTeam }: MeetingRowProps) {
  const theme = useAppTheme();
  const router = useRouter();

  const styles = StyleSheet.create({
    border: { borderRadius: 3, bottom: 0, left: 0, position: 'absolute', top: 0, width: 3 },
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 22,
      justifyContent: 'center',
      width: 22,
    },
    chipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
    content: {
      paddingHorizontal: theme.spacing.md,
      paddingLeft: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      position: 'relative',
    },
    continuity: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginTop: theme.spacing.xs,
    },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs },
    mainRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    meta: {
      color: theme.colors.textMuted,
      flex: 1,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    metaRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xs,
    },
    root: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
      overflow: 'hidden',
    },
    score: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
    statCell: { alignItems: 'center' },
    statLabel: { color: theme.colors.textMuted, fontSize: Math.max(9, theme.fontSizes.xs - 2) },
    statValue: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs },
    statsRow: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.xs },
    teamName: { color: theme.colors.textPrimary, flex: 1, fontSize: theme.fontSizes.sm },
    teamNameRight: { textAlign: 'right' },
  });

  // goalsFor/goalsAgainst sono orientati sulla squadra di casa della partita in arrivo;
  // playedAtUpcomingVenue dice se quella squadra giocava in casa anche in questa sfida. Per
  // mostrare le squadre nell'ordine in cui giocarono davvero si scambia solo la presentazione,
  // mai l'esito: quello resta dal punto di vista della casa in arrivo, come i pallini dell'intestazione.
  const left = meeting.playedAtUpcomingVenue ? homeTeam : awayTeam;
  const right = meeting.playedAtUpcomingVenue ? awayTeam : homeTeam;
  const leftGoals = meeting.playedAtUpcomingVenue ? meeting.goalsFor : meeting.goalsAgainst;
  const rightGoals = meeting.playedAtUpcomingVenue ? meeting.goalsAgainst : meeting.goalsFor;

  const outcome: ResultDot =
    meeting.goalsFor > meeting.goalsAgainst
      ? 'W'
      : meeting.goalsFor < meeting.goalsAgainst
        ? 'L'
        : 'D';

  const outcomeColor =
    outcome === 'W'
      ? theme.colors.success
      : outcome === 'L'
        ? theme.colors.danger
        : theme.colors.textMuted;

  const outcomeLetter =
    outcome === 'W'
      ? mh('header.dot.win', 'V')
      : outcome === 'L'
        ? mh('header.dot.loss', 'S')
        : mh('header.dot.draw', 'P');

  const statCells =
    family === 'statistics'
      ? [
          {
            key: 'corners',
            value: `${dash(meeting.cornersFor)}-${dash(meeting.cornersAgainst)}`,
            label: mh('meetings.corners', 'corner'),
          },
          {
            key: 'sot',
            value: `${dash(meeting.shotsOnTargetFor)}-${dash(meeting.shotsOnTargetAgainst)}`,
            label: mh('meetings.shotsOnTarget', 'tiri in porta'),
          },
          { key: 'cards', value: dash(meeting.cardsTotal), label: mh('meetings.cards', 'gialli') },
        ]
      : [];

  return (
    <TouchableRipple
      onPress={() => router.push(`/match/${meeting.fixtureId}`)}
      accessibilityRole="button"
      accessibilityLabel={`${left.name} ${leftGoals} ${right.name} ${rightGoals}`}
      testID={`headtohead.meeting.${meeting.fixtureId}`}
      style={styles.root}
    >
      <View style={styles.content}>
        <View
          style={[styles.border, { backgroundColor: outcomeColor }]}
          testID={`headtohead.meeting.border.${meeting.fixtureId}`}
        />

        <View style={styles.metaRow}>
          <Text style={styles.date} testID={`headtohead.meeting.date.${meeting.fixtureId}`}>
            {formatMeetingDate(meeting.date)}
          </Text>
          <Text
            style={styles.meta}
            numberOfLines={1}
            testID={`headtohead.meeting.meta.${meeting.fixtureId}`}
          >
            {[meeting.leagueName, meeting.seasonName].filter((part) => part).join(' · ')}
          </Text>
          <View style={[styles.chip, { backgroundColor: withAlpha(outcomeColor, 0.18) }]}>
            <Text
              style={[styles.chipText, { color: outcomeColor }]}
              testID={`headtohead.meeting.chip.${meeting.fixtureId}`}
            >
              {outcomeLetter}
            </Text>
          </View>
        </View>

        <View style={styles.mainRow}>
          <TeamLogo
            team={left}
            size={24}
            testID={`headtohead.meeting.logo.left.${meeting.fixtureId}`}
          />
          <Text
            style={styles.teamName}
            numberOfLines={1}
            testID={`headtohead.meeting.team.left.${meeting.fixtureId}`}
          >
            {left.name}
          </Text>
          <Text
            style={[styles.score, { color: outcomeColor }]}
            testID={`headtohead.meeting.result.${meeting.fixtureId}`}
          >
            {`${leftGoals} - ${rightGoals}`}
          </Text>
          <Text
            style={[styles.teamName, styles.teamNameRight]}
            numberOfLines={1}
            testID={`headtohead.meeting.team.right.${meeting.fixtureId}`}
          >
            {right.name}
          </Text>
          <TeamLogo
            team={right}
            size={24}
            testID={`headtohead.meeting.logo.right.${meeting.fixtureId}`}
          />
        </View>

        {family === 'statistics' ? (
          <View style={styles.statsRow} testID={`headtohead.meeting.stats.${meeting.fixtureId}`}>
            {statCells.map((cell) => (
              <View key={cell.key} style={styles.statCell}>
                <Text style={styles.statValue}>{cell.value}</Text>
                <Text style={styles.statLabel}>{cell.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {meeting.continuity !== null ? (
          <Text
            style={styles.continuity}
            testID={`headtohead.meeting.relevance.${meeting.fixtureId}`}
          >
            {mh(
              'meetings.continuity',
              'Di quelle rose sono ancora in squadra il {{value}}% dei giocatori',
              { value: Math.round(meeting.continuity * 100) },
            )}
          </Text>
        ) : null}
      </View>
    </TouchableRipple>
  );
}
