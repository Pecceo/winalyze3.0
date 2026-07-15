// File: src/modules/leagues/predictions/components/PredictionMatchCard.tsx
// Description: Match card with collapsible prediction list.

import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { ActivityIndicator, Button, Surface } from 'react-native-paper';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { AppErrorState, AppEmptyState } from '@/shared/ui/states';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import { lp } from '../i18n/register';
import type { PredictionCard, PredictionFixture } from '../types';

import { PredictionItem } from './PredictionItem';

type PredictionMatchCardProps = {
  fixture: PredictionFixture;
  expanded: boolean;
  predictions: PredictionCard[];
  loadingPredictions: boolean;
  refreshingPredictions?: boolean;
  predictionsError: Error | null;
  onTogglePredictions: () => void;
  onRetryPredictions: () => void;
};

function formatKickoffTime(dateISO: string) {
  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

export function PredictionMatchCard({
  fixture,
  expanded,
  predictions,
  loadingPredictions,
  refreshingPredictions = false,
  predictionsError,
  onTogglePredictions,
  onRetryPredictions,
}: PredictionMatchCardProps) {
  const theme = useAppTheme();

  const cardRadius = theme.radius.md;
  const timeFontSize = Math.round((theme.fontSizes.md + theme.fontSizes.lg) / 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);
  const logoSize = Math.round(theme.spacing['4xl']);

  const homeLogoUri =
    fixture.homeTeam.logo ||
    (fixture.homeTeam.name
      ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(fixture.homeTeam.name)}`
      : undefined);
  const awayLogoUri =
    fixture.awayTeam.logo ||
    (fixture.awayTeam.name
      ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(fixture.awayTeam.name)}`
      : undefined);

  const time = formatKickoffTime(fixture.date);

  const styles = useMemo(() => {
    const next: {
      actionButton: ViewStyle;
      actionButtonContent: ViewStyle;
      actionButtonLabel: TextStyle;
      actionButtonWrap: ViewStyle;
      card: ViewStyle;
      cardBody: ViewStyle;
      cardClip: ViewStyle;
      collapsibleWrap: ViewStyle;
      disclaimer: TextStyle;
      logo: ImageStyle;
      lossText: TextStyle;
      outcomeSummaryRow: ViewStyle;
      outcomeSummaryText: TextStyle;
      refreshing: ViewStyle;
      voidText: TextStyle;
      winText: TextStyle;
      scoreCol: ViewStyle;
      status: TextStyle;
      teamCol: ViewStyle;
      teamName: TextStyle;
      teamsRow: ViewStyle;
      timeCentered: TextStyle;
    } = {
      actionButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
      },
      actionButtonContent: {
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
      },
      actionButtonLabel: {
        color: theme.colors.white,
        fontFamily: theme.textVariants.label.fontFamily,
      },
      actionButtonWrap: {
        alignItems: 'center',
        marginBottom: theme.spacing.sm,
        marginTop: theme.spacing.md,
      },
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: cardRadius,
        marginBottom: theme.spacing.lg,
      },
      cardBody: {
        paddingHorizontal: theme.spacing.md,
        paddingTop: theme.spacing.sm,
      },
      cardClip: {
        borderRadius: cardRadius,
        overflow: 'hidden',
      },
      collapsibleWrap: {
        backgroundColor: theme.colors.surfaceAlt,
        borderTopColor: theme.colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        padding: theme.spacing.sm,
      },
      disclaimer: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.sm,
      },
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.sm,
        width: logoSize,
      },
      outcomeSummaryRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'center',
        marginTop: theme.spacing.sm,
      },
      outcomeSummaryText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      lossText: { color: theme.colors.danger },
      voidText: { color: theme.colors.textMuted },
      winText: { color: theme.colors.success },
      refreshing: {
        marginLeft: theme.spacing.xs,
      },
      scoreCol: { alignItems: 'center', flex: 1, justifyContent: 'center' },
      status: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.xs,
      },
      teamCol: { alignItems: 'center', flex: 1 },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
      timeCentered: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: timeFontSize,
      },
    };

    return next;
  }, [cardRadius, logoSize, teamNameSize, theme, timeFontSize]);

  const isLive = fixture.status === 'LIVE';
  const isFinished = isFinalStatus(fixture.status);
  const centerValue =
    isFinished && fixture.scoreHome !== null && fixture.scoreAway !== null
      ? `${fixture.scoreHome} - ${fixture.scoreAway}`
      : time;

  const settledSummary = useMemo(() => {
    return predictions.reduce(
      (acc, prediction) => {
        if (prediction.settledOutcome === 'win') acc.win += 1;
        if (prediction.settledOutcome === 'loss') acc.loss += 1;
        if (prediction.settledOutcome === 'void') acc.void += 1;
        return acc;
      },
      { win: 0, loss: 0, void: 0 },
    );
  }, [predictions]);
  const hasSettledSummary = settledSummary.win + settledSummary.loss + settledSummary.void > 0;

  const resolvePredictionTeamLogo = (prediction: PredictionCard) => {
    if (prediction.scope !== 'team') return undefined;
    if (prediction.teamId === fixture.homeTeam.id) return homeLogoUri;
    if (prediction.teamId === fixture.awayTeam.id) return awayLogoUri;
    return undefined;
  };

  const resolvePlayerImage = (prediction: PredictionCard) => {
    if (prediction.scope !== 'player') return undefined;
    const playerImagePath = prediction.playerImagePath;
    if (typeof playerImagePath !== 'string') return undefined;
    const normalized = playerImagePath.trim();
    return normalized.length > 0 ? normalized : undefined;
  };

  return (
    <Surface style={styles.card} elevation={0} testID={`predictions-card-${fixture.id}`}>
      <View style={styles.cardClip}>
        <View style={styles.cardBody}>
          <View style={styles.teamsRow}>
            <View style={styles.teamCol}>
              <Image
                source={homeLogoUri ?? null}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory-disk"
                onError={() =>
                  logger.warn('PredictionsMatchCard.logo:error', {
                    side: 'home',
                    uri: homeLogoUri,
                    id: fixture.id,
                  })
                }
              />
              <Text style={styles.teamName} numberOfLines={2}>
                {fixture.homeTeam.name}
              </Text>
            </View>

            <View style={styles.scoreCol}>
              <Text style={styles.timeCentered}>{centerValue}</Text>
              {isLive ? <Text style={styles.status}>{lp('status.live', 'Live')}</Text> : null}
              {!isLive && isFinished ? (
                <Text style={styles.status}>{lp('status.finished', 'Finale')}</Text>
              ) : null}
            </View>

            <View style={styles.teamCol}>
              <Image
                source={awayLogoUri ?? null}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory-disk"
                onError={() =>
                  logger.warn('PredictionsMatchCard.logo:error', {
                    side: 'away',
                    uri: awayLogoUri,
                    id: fixture.id,
                  })
                }
              />
              <Text style={styles.teamName} numberOfLines={2}>
                {fixture.awayTeam.name}
              </Text>
            </View>
          </View>

          {hasSettledSummary ? (
            <View style={styles.outcomeSummaryRow}>
              <Text style={[styles.outcomeSummaryText, styles.winText]}>
                {settledSummary.win} ✓
              </Text>
              <Text style={[styles.outcomeSummaryText, styles.lossText]}>
                {settledSummary.loss} ✕
              </Text>
              {settledSummary.void > 0 ? (
                <Text style={[styles.outcomeSummaryText, styles.voidText]}>
                  {settledSummary.void} —
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.actionButtonWrap}>
            <Button
              mode="outlined"
              onPress={onTogglePredictions}
              style={styles.actionButton}
              contentStyle={styles.actionButtonContent}
              labelStyle={styles.actionButtonLabel}
              textColor={theme.colors.white}
              accessibilityRole="button"
              accessibilityLabel={
                expanded
                  ? lp('actions.hide', 'Nascondi pronostici')
                  : lp('actions.show', 'Mostra pronostici')
              }
              accessibilityHint={lp(
                'card.toggleHint',
                'Mostra o nasconde i pronostici della partita',
              )}
              testID={`predictions-toggle-${fixture.id}`}
            >
              {expanded
                ? lp('actions.hide', 'Nascondi pronostici')
                : lp('actions.show', 'Mostra pronostici')}
            </Button>
            {refreshingPredictions ? (
              <ActivityIndicator
                style={styles.refreshing}
                size={Math.max(12, theme.fontSizes.xs)}
              />
            ) : null}
          </View>
        </View>

        {expanded ? (
          <View style={styles.collapsibleWrap}>
            {loadingPredictions && predictions.length === 0 ? (
              <AppEmptyState
                title={lp('states.loadingPredictions', 'Generazione pronostici in corso...')}
              />
            ) : predictionsError && predictions.length === 0 ? (
              <AppErrorState
                title={t('common.errorTitle', 'Errore')}
                subtitle={lp(
                  'states.errorPredictions',
                  'Impossibile generare i pronostici per questa partita',
                )}
                retryLabel={t('common.retry', 'Riprova')}
                onRetry={onRetryPredictions}
                debugMessage={__DEV__ ? predictionsError.message : undefined}
              />
            ) : predictions.length === 0 ? (
              <AppEmptyState
                title={lp(
                  'states.emptyPredictions',
                  'Nessun pronostico disponibile per questa partita',
                )}
              />
            ) : (
              <View testID={`predictions-list.${fixture.id}`}>
                <Text style={styles.disclaimer}>
                  {lp(
                    'disclaimer.lines',
                    'Le linee proposte sono ipotesi statistiche: non sono reali, non provengono da bookmaker e non rappresentano certezze. Se trovi la stessa linea, la probabilita stimata e quella indicata.',
                  )}
                </Text>
                {predictions.map((prediction) => {
                  const teamLogoUri = resolvePredictionTeamLogo(prediction);
                  const playerImageUri = resolvePlayerImage(prediction);
                  return (
                    <PredictionItem
                      key={prediction.id}
                      prediction={prediction}
                      {...(teamLogoUri ? { teamLogoUri } : {})}
                      {...(playerImageUri ? { playerImageUri } : {})}
                    />
                  );
                })}
              </View>
            )}
          </View>
        ) : null}
      </View>
    </Surface>
  );
}
