// File: src/modules/leagues/predictions/components/PredictionMatchCard.tsx
// Description: Match card with collapsible prediction list.

import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { ActivityIndicator, Button, Surface } from 'react-native-paper';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { AppErrorState, AppEmptyState } from '@/shared/ui/states';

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

type ScopeFilter = PredictionCard['scope'];

function formatKickoffTime(dateISO: string) {
  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function isFinalStatus(status: string) {
  const normalized = status.trim().toUpperCase();
  return normalized === 'FT' || normalized === 'AET' || normalized === 'PEN';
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

  const scopeControlsFade = useRef(new Animated.Value(0)).current;

  const [selectedScope, setSelectedScope] = useState<ScopeFilter | null>(null);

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

  const scopeOptions = [
    { key: 'player' as const, label: lp('filters.scope.player', 'Giocatore') },
    { key: 'team' as const, label: lp('filters.scope.team', 'Squadra') },
    { key: 'referee' as const, label: lp('filters.scope.match', 'Partita') },
  ];

  const time = formatKickoffTime(fixture.date);

  const styles = useMemo(() => {
    const next: {
      actionButton: ViewStyle;
      actionButtonContent: ViewStyle;
      actionButtonLabel: TextStyle;
      actionButtonWrap: ViewStyle;
      card: ViewStyle;
      cardBody: ViewStyle;
      collapsibleWrap: ViewStyle;
      disclaimer: TextStyle;
      filterButton: ViewStyle;
      filterButtonActive: ViewStyle;
      filterButtonLabel: TextStyle;
      filterButtonLabelActive: TextStyle;
      filterHint: TextStyle;
      filterSection: ViewStyle;
      filterSectionButtons: ViewStyle;
      filterTitle: TextStyle;
      logo: ImageStyle;
      outcomeSummaryRow: ViewStyle;
      outcomeSummaryText: TextStyle;
      refreshing: ViewStyle;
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
        overflow: 'hidden',
      },
      cardBody: {
        paddingHorizontal: theme.spacing.md,
        paddingTop: theme.spacing.sm,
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
      filterButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        marginRight: theme.spacing.xs,
        marginTop: theme.spacing.xs,
      },
      filterButtonActive: {
        backgroundColor: theme.colors.accentSoft,
      },
      filterButtonLabel: {
        color: theme.colors.white,
        fontFamily: theme.textVariants.label.fontFamily,
        fontSize: theme.fontSizes.xs,
      },
      filterButtonLabelActive: {
        color: theme.colors.white,
        fontFamily: theme.fonts.semibold,
      },
      filterHint: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.sm,
      },
      filterSection: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.sm,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      filterSectionButtons: {
        alignItems: 'center',
        flexDirection: 'row',
        flexWrap: 'wrap',
      },
      filterTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginBottom: theme.spacing.xs,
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

  useEffect(() => {
    if (!expanded || loadingPredictions || predictions.length === 0) {
      scopeControlsFade.setValue(0);
      return;
    }

    scopeControlsFade.setValue(0);
    Animated.timing(scopeControlsFade, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [expanded, loadingPredictions, predictions.length, scopeControlsFade]);

  const isLive = fixture.status === 'LIVE';
  const isFinished = isFinalStatus(fixture.status);
  const centerValue =
    isFinished && fixture.scoreHome !== null && fixture.scoreAway !== null
      ? `${fixture.scoreHome} - ${fixture.scoreAway}`
      : time;

  const filteredPredictions = useMemo(() => {
    if (!selectedScope) return [];
    return predictions.filter((prediction) => prediction.scope === selectedScope);
  }, [predictions, selectedScope]);

  const visiblePredictions = filteredPredictions;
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

  const handleSelectScope = (scope: ScopeFilter) => {
    setSelectedScope(scope);
  };

  const scopeFadeStyle = {
    opacity: scopeControlsFade,
    transform: [
      {
        translateY: scopeControlsFade.interpolate({
          inputRange: [0, 1],
          outputRange: [6, 0],
        }),
      },
    ],
  };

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
            <Text style={styles.outcomeSummaryText}>
              {lp('card.summary.win', '🟢 {{count}}', { count: settledSummary.win })}
            </Text>
            <Text style={styles.outcomeSummaryText}>
              {lp('card.summary.loss', '🔴 {{count}}', { count: settledSummary.loss })}
            </Text>
            <Text style={styles.outcomeSummaryText}>
              {lp('card.summary.void', '⚪ {{count}}', { count: settledSummary.void })}
            </Text>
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
            <ActivityIndicator style={styles.refreshing} size={Math.max(12, theme.fontSizes.xs)} />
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
            <View>
              <Animated.View style={[styles.filterSection, scopeFadeStyle]}>
                <Text style={styles.filterTitle}>{lp('filters.scope.title', 'Categoria')}</Text>
                <View style={styles.filterSectionButtons}>
                  {scopeOptions.map((scope) => {
                    const active = selectedScope === scope.key;
                    return (
                      <Button
                        key={scope.key}
                        mode="outlined"
                        compact
                        style={[styles.filterButton, active ? styles.filterButtonActive : null]}
                        contentStyle={styles.actionButtonContent}
                        labelStyle={[
                          styles.filterButtonLabel,
                          active ? styles.filterButtonLabelActive : null,
                        ]}
                        textColor={theme.colors.white}
                        onPress={() => handleSelectScope(scope.key)}
                      >
                        {scope.label}
                      </Button>
                    );
                  })}
                </View>
              </Animated.View>

              {!selectedScope ? (
                <Text style={styles.filterHint}>
                  {lp(
                    'filters.hints.selectScope',
                    'Seleziona Giocatore, Squadra o Partita per visualizzare i pronostici filtrati.',
                  )}
                </Text>
              ) : null}

              <Text style={styles.disclaimer}>
                {lp(
                  'disclaimer.lines',
                  'Le linee proposte sono ipotesi statistiche: non sono reali, non provengono da bookmaker e non rappresentano certezze. Se trovi la stessa linea, la probabilita stimata e quella indicata.',
                )}
              </Text>

              {selectedScope && visiblePredictions.length === 0 ? (
                <AppEmptyState
                  title={lp(
                    'states.emptyFiltered',
                    'Nessun pronostico disponibile per il filtro selezionato',
                  )}
                />
              ) : selectedScope ? (
                visiblePredictions.map((prediction) => {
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
                })
              ) : null}
            </View>
          )}
        </View>
      ) : null}
    </Surface>
  );
}
