// File: src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx
// Descrizione: Blocco "quando si sblocca" della vista classica.
// Responsabilità: Anello del minuto medio, due barre a doppio segmento (chi sblocca, gol per
// tempo) coi numeri dentro, chip 0-0 all'intervallo e le sei fasce con intensità e conteggio
// dentro la barra. Nessuna logica di calcolo.
// Utilizzo: Renderizzata dalla sola ClassicHeadToHeadView.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import type { H2HTeamIdentity } from '../types/domain';
import type { GoalTimingSummary } from '../utils/goalTiming';

import { MinuteRing } from './MinuteRing';

export type GoalTimingCardProps = {
  summary: GoalTimingSummary;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

const BAR_MAX_HEIGHT = 90;
const SPLIT_BAR_HEIGHT = 28;

export function GoalTimingCard({ summary, homeTeam, awayTeam }: GoalTimingCardProps) {
  const theme = useAppTheme();

  // StyleSheet.create resta fuori da useMemo: react-native/no-unused-styles risolve il
  // nome della stylesheet da node.parent.id, che un useMemo(() => StyleSheet.create(...))
  // non espone (l'arrow function non ha .id), e marcherebbe ogni stile come inutilizzato.
  const styles = StyleSheet.create({
    bandBar: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      paddingTop: 3,
    },
    bandColumn: { flex: 1, marginHorizontal: 2 },
    bandCount: { fontFamily: theme.fonts.bold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    bandLabel: { color: theme.colors.textMuted, flex: 1, textAlign: 'center' },
    bandsRow: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      height: BAR_MAX_HEIGHT,
    },
    barCaption: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.xs,
    },
    barsColumn: { flex: 1, gap: theme.spacing.sm },
    chip: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.pill,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    chipText: { color: theme.colors.textSecondary, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    labelsRow: { flexDirection: 'row', marginTop: theme.spacing.xs },
    muted: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
    root: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    splitBar: {
      borderRadius: theme.radius.sm,
      flexDirection: 'row',
      height: SPLIT_BAR_HEIGHT,
      overflow: 'hidden',
    },
    splitLeft: { paddingLeft: theme.spacing.sm },
    splitRight: { paddingRight: theme.spacing.sm },
    splitSegment: { alignItems: 'center', justifyContent: 'center' },
    splitText: { fontFamily: theme.fonts.bold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    summaryRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.md,
    },
    title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  });

  if (summary.covered === 0) return null;

  const maxShare = Math.max(...summary.bands.map((band) => band.share), 0.0001);
  const openerTotal = summary.openedByHome + summary.openedByAway;

  return (
    <View style={styles.root} testID="headtohead.timing">
      <Text style={styles.title}>{mh('timing.title', 'Quando si sblocca')}</Text>

      <View style={styles.summaryRow}>
        <MinuteRing minute={summary.firstGoalMinute} testID="headtohead.timing.ring" />

        <View style={styles.barsColumn}>
          {openerTotal > 0 ? (
            <View>
              <Text style={styles.barCaption}>{mh('timing.openerBar', 'chi sblocca')}</Text>
              <View
                style={styles.splitBar}
                testID="headtohead.timing.opener"
                accessibilityLabel={`${summary.openedByHome} ${homeTeam.name}, ${summary.openedByAway} ${awayTeam.name}`}
              >
                {summary.openedByHome > 0 ? (
                  <View
                    style={[
                      styles.splitSegment,
                      styles.splitLeft,
                      {
                        backgroundColor: withAlpha(theme.colors.success, 0.18),
                        flex: summary.openedByHome,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.splitText, { color: theme.colors.success }]}
                      testID="headtohead.timing.opener.home"
                      numberOfLines={1}
                    >
                      {`${homeTeam.name} ${summary.openedByHome}`}
                    </Text>
                  </View>
                ) : null}
                {summary.openedByAway > 0 ? (
                  <View
                    style={[
                      styles.splitSegment,
                      styles.splitRight,
                      {
                        backgroundColor: withAlpha(theme.colors.danger, 0.18),
                        flex: summary.openedByAway,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.splitText, { color: theme.colors.danger }]}
                      testID="headtohead.timing.opener.away"
                      numberOfLines={1}
                    >
                      {`${summary.openedByAway} ${awayTeam.name}`}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {summary.firstHalfGoals + summary.secondHalfGoals > 0 ? (
            <View>
              <Text style={styles.barCaption}>{mh('timing.halvesBar', 'gol per tempo')}</Text>
              <View
                style={styles.splitBar}
                testID="headtohead.timing.halves"
                accessibilityLabel={mh(
                  'timing.halves',
                  '{{first}} gol nel primo tempo, {{second}} nel secondo',
                  { first: summary.firstHalfGoals, second: summary.secondHalfGoals },
                )}
              >
                {summary.firstHalfGoals > 0 ? (
                  <View
                    style={[
                      styles.splitSegment,
                      styles.splitLeft,
                      {
                        backgroundColor: withAlpha(theme.colors.info, 0.18),
                        flex: summary.firstHalfGoals,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.splitText, { color: theme.colors.info }]}
                      testID="headtohead.timing.halves.first"
                      numberOfLines={1}
                    >
                      {`${mh('timing.firstHalf', '1º tempo')} ${summary.firstHalfGoals}`}
                    </Text>
                  </View>
                ) : null}
                {summary.secondHalfGoals > 0 ? (
                  <View
                    style={[
                      styles.splitSegment,
                      styles.splitRight,
                      {
                        backgroundColor: withAlpha(theme.colors.info, 0.35),
                        flex: summary.secondHalfGoals,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.splitText, { color: theme.colors.info }]}
                      testID="headtohead.timing.halves.second"
                      numberOfLines={1}
                    >
                      {`${summary.secondHalfGoals} ${mh('timing.secondHalf', '2º tempo')}`}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </View>

      <View style={[styles.chip, { backgroundColor: withAlpha(theme.colors.textSecondary, 0.18) }]}>
        <Text style={styles.chipText} testID="headtohead.timing.goalless">
          {mh('timing.goallessChip', "0-0 all'intervallo {{count}}/{{sample}}", {
            count: summary.goallessHalfTime,
            sample: summary.goallessHalfTimeSample,
          })}
        </Text>
      </View>

      <View
        style={styles.bandsRow}
        testID="headtohead.timing.bands"
        accessibilityLabel={summary.bands
          .map((band) => `${band.from}-${band.to}: ${band.goals}`)
          .join(', ')}
      >
        {summary.bands.map((band) => {
          const height = Math.max(2, Math.round((band.share / maxShare) * BAR_MAX_HEIGHT));
          const intensity = 0.25 + 0.55 * (band.share / maxShare);
          const peak = band.share === maxShare && band.goals > 0;
          return (
            <View key={`${band.from}-${band.to}`} style={styles.bandColumn}>
              <View
                style={[
                  styles.bandBar,
                  { backgroundColor: withAlpha(theme.colors.info, intensity), height },
                ]}
                testID={`headtohead.timing.band.${band.from}`}
              >
                {band.goals > 0 ? (
                  <Text
                    style={[
                      styles.bandCount,
                      { color: peak ? theme.colors.background : theme.colors.textPrimary },
                    ]}
                    testID={`headtohead.timing.band.count.${band.from}`}
                  >
                    {band.goals}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.labelsRow}>
        {summary.bands.map((band) => (
          <Text key={`label-${band.from}`} style={styles.bandLabel}>
            {`${band.from}-${band.to}`}
          </Text>
        ))}
      </View>

      {summary.covered < summary.total ? (
        <Text style={styles.muted} testID="headtohead.timing.coverage">
          {mh('timing.coverage', 'calcolato su {{covered}} sfide su {{total}}', {
            covered: summary.covered,
            total: summary.total,
          })}
        </Text>
      ) : null}
    </View>
  );
}
