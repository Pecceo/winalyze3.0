// File: src/modules/match/upcoming/combined-formations/components/ControlCard.tsx
// Descrizione: Pannello di controllo per filtri metriche, toggle avg/x90 e dettaglio giocatori.
// Responsabilita: Esporre controlli e vista compatta di selezionato/vicini.
// Utilizzo: Usato dalla CombinedFormationsScreen.

import { Image } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';
import { Chip, Switch } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { cf } from '../i18n/register';
import type { PlayerView, StatType } from '../types';
import { computeExpectedValue } from '../utils/expected';

export type ControlCardProps = {
  activeStatType: StatType;
  setActiveStatType: (s: StatType) => void;
  isX90Mode: boolean;
  setIsX90Mode: (v: boolean) => void;
  selectedPlayer?: PlayerView | null;
  nearbyPlayers?: PlayerView[];
  getStatValue?: (p: PlayerView, type?: StatType) => number;
  getOpponentStatValue?: (p: PlayerView, type?: StatType) => number;
  statsReady?: boolean;
};

export const ControlCard = memo(function ControlCard({
  activeStatType,
  setActiveStatType,
  isX90Mode,
  setIsX90Mode,
  selectedPlayer,
  nearbyPlayers,
  getStatValue,
  getOpponentStatValue,
  statsReady = true,
}: ControlCardProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const statLabel = useMemo(() => {
    if (activeStatType === 'FALLI_SUBITI') return cf('stats.fouled', 'Falli subiti');
    if (activeStatType === 'CONTRASTI') return cf('stats.tackles', 'Contrasti');
    return cf('stats.fouls', 'Falli fatti');
  }, [activeStatType]);

  const nearbyTitle = useMemo(() => {
    if (activeStatType === 'FALLI_FATTI') {
      return cf('nearby.avg_fouled', 'Media falli subiti giocatori vicini');
    }
    if (activeStatType === 'FALLI_SUBITI') {
      return cf('nearby.avg_fouls', 'Media falli fatti giocatori vicini');
    }
    return cf('nearby.avg_tackles', 'Media contrasti giocatori vicini');
  }, [activeStatType]);

  const selectedValue = selectedPlayer
    ? (getStatValue?.(selectedPlayer, activeStatType) ?? 0)
    : null;

  const nearbyValues = useMemo(() => {
    if (!selectedPlayer || !nearbyPlayers || nearbyPlayers.length === 0) return null;
    return nearbyPlayers
      .map((player) => getOpponentStatValue?.(player, activeStatType) ?? 0)
      .filter((value) => Number.isFinite(value));
  }, [activeStatType, getOpponentStatValue, nearbyPlayers, selectedPlayer]);

  const expectedValue = useMemo(() => {
    if (selectedValue === null) return null;
    if (!nearbyValues || nearbyValues.length === 0) {
      return computeExpectedValue(selectedValue, [], activeStatType).expected;
    }
    return computeExpectedValue(selectedValue, nearbyValues, activeStatType).expected;
  }, [activeStatType, nearbyValues, selectedValue]);

  const expectedSuffix = useMemo(
    () =>
      cf('expected.match_suffix', '{{category}} in questa partita', {
        category: statLabel.toLowerCase(),
      }),
    [statLabel],
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.filtersRow}>
        <Chip
          accessibilityRole="button"
          accessibilityState={{ selected: activeStatType === 'FALLI_FATTI' }}
          accessibilityLabel={cf('stats.fouls', 'Falli fatti')}
          mode="outlined"
          compact
          showSelectedCheck={false}
          onPress={() => setActiveStatType('FALLI_FATTI')}
          testID="combined-stat-falli-fatti"
          style={[
            styles.segment,
            activeStatType === 'FALLI_FATTI' ? styles.segmentActive : styles.segmentIdle,
          ]}
          textStyle={[
            styles.segmentText,
            activeStatType === 'FALLI_FATTI' ? styles.segmentTextActive : styles.segmentTextIdle,
          ]}
        >
          {cf('stats.fouls', 'Falli fatti')}
        </Chip>
        <Chip
          accessibilityRole="button"
          accessibilityState={{ selected: activeStatType === 'FALLI_SUBITI' }}
          accessibilityLabel={cf('stats.fouled', 'Falli subiti')}
          mode="outlined"
          compact
          showSelectedCheck={false}
          onPress={() => setActiveStatType('FALLI_SUBITI')}
          testID="combined-stat-falli-subiti"
          style={[
            styles.segment,
            activeStatType === 'FALLI_SUBITI' ? styles.segmentActive : styles.segmentIdle,
          ]}
          textStyle={[
            styles.segmentText,
            activeStatType === 'FALLI_SUBITI' ? styles.segmentTextActive : styles.segmentTextIdle,
          ]}
        >
          {cf('stats.fouled', 'Falli subiti')}
        </Chip>
        <Chip
          accessibilityRole="button"
          accessibilityState={{ selected: activeStatType === 'CONTRASTI' }}
          accessibilityLabel={cf('stats.tackles', 'Contrasti')}
          mode="outlined"
          compact
          showSelectedCheck={false}
          onPress={() => setActiveStatType('CONTRASTI')}
          testID="combined-stat-contrasti"
          style={[
            styles.segment,
            activeStatType === 'CONTRASTI' ? styles.segmentActive : styles.segmentIdle,
          ]}
          textStyle={[
            styles.segmentText,
            activeStatType === 'CONTRASTI' ? styles.segmentTextActive : styles.segmentTextIdle,
          ]}
        >
          {cf('stats.tackles', 'Contrasti')}
        </Chip>
      </View>

      {!statsReady ? (
        <Text style={styles.note}>
          {cf(
            'stats_unavailable_short',
            'Statistiche parziali: le previsioni potrebbero essere limitate.',
          )}
        </Text>
      ) : null}

      <View style={[styles.sectionBlock, styles.selectedSection]}>
        {selectedPlayer ? (
          <View style={styles.selectedContent}>
            <Text style={styles.playerName}>{formatPlayerName(selectedPlayer.name)}</Text>
            <View style={styles.selectedAvatar}>
              {selectedPlayer.photo ? (
                <Image
                  source={{ uri: selectedPlayer.photo }}
                  style={styles.selectedAvatarImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : (
                <View style={[styles.selectedAvatarImage, styles.photoPlaceholder]}>
                  <Text style={styles.photoPlaceholderText}>N/A</Text>
                </View>
              )}
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>{statLabel}</Text>
              <Text style={styles.metricSeparator}>·</Text>
              <Text style={styles.metricValue}>{(selectedValue ?? 0).toFixed(2)}</Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.emptyText, styles.selectedEmpty]}>
            {cf('select_player', 'Seleziona un giocatore')}
          </Text>
        )}
        <View style={styles.modeRow}>
          <Text style={[styles.modeValue, !isX90Mode && styles.modeValueActive]}>AVG</Text>
          <View style={styles.switchWrap}>
            <Switch
              value={isX90Mode}
              onValueChange={setIsX90Mode}
              color={theme.colors.accent}
              trackColor={{
                false: theme.colors.surfaceAlt ?? theme.colors.surface,
                true: theme.colors.accentSoft ?? theme.colors.accent,
              }}
              ios_backgroundColor={theme.colors.surfaceAlt ?? theme.colors.surface}
              testID="combined-toggle-x90"
            />
          </View>
          <Text style={[styles.modeValue, isX90Mode && styles.modeValueActive]}>X90</Text>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.blockTitle}>{nearbyTitle}</Text>
        {nearbyPlayers && nearbyPlayers.length > 0 ? (
          nearbyPlayers.map((player, index) => (
            <View key={String(player.id)} style={styles.nearbyItem}>
              <Text style={styles.nearbyRank}>{index + 1}</Text>
              <View style={styles.nearbyAvatar}>
                {player.photo ? (
                  <Image
                    source={{ uri: player.photo }}
                    style={styles.nearbyAvatarImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={[styles.nearbyAvatarImage, styles.photoPlaceholder]}>
                    <Text style={styles.photoPlaceholderText}>N/A</Text>
                  </View>
                )}
              </View>
              <Text style={styles.nearbyName} numberOfLines={1}>
                {formatPlayerName(player.name)}
              </Text>
              <Text style={styles.nearbyValue}>
                {(getOpponentStatValue?.(player, activeStatType) ?? 0).toFixed(2)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            {cf('nearby.empty', 'Nessun avversario vicino trovato')}
          </Text>
        )}

        {expectedValue !== null ? (
          <Text style={styles.expectedText}>
            {cf('expected.match_prefix', 'Valore atteso di')}{' '}
            <Text style={styles.expectedValue}>{expectedValue.toFixed(2)}</Text> {expectedSuffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

ControlCard.displayName = 'ControlCard';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    blockTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xl,
      marginBottom: theme.spacing.lg,
      textAlign: 'center',
    },
    emptyText: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.sm,
    },
    expectedText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      lineHeight: Math.round(theme.fontSizes.sm * 1.35),
      marginTop: theme.spacing.xxl,
      textAlign: 'center',
    },
    expectedValue: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    filtersRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    metricLabel: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      textTransform: 'uppercase',
    },
    metricRow: {
      alignItems: 'center',
      flexDirection: 'row',
      marginTop: theme.spacing.sm,
    },
    metricSeparator: {
      color: theme.colors.textMuted,
      marginHorizontal: theme.spacing.xs,
    },
    metricValue: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
    modeRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: theme.spacing.lg,
    },
    modeValue: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      minWidth: 28,
      textAlign: 'center',
    },
    modeValueActive: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
    },
    nearbyAvatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: 17,
      height: 34,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      overflow: 'hidden',
      padding: 2,
      width: 34,
    },
    nearbyAvatarImage: {
      borderRadius: 15,
      height: 30,
      width: 30,
    },
    nearbyItem: {
      alignItems: 'center',
      flexDirection: 'row',
      marginBottom: theme.spacing.sm,
    },
    nearbyName: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
    },
    nearbyRank: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      marginRight: theme.spacing.sm,
      width: 12,
    },
    nearbyValue: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
      minWidth: 48,
      textAlign: 'right',
    },
    note: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.sm,
      marginBottom: theme.spacing.sm,
    },
    photoPlaceholder: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
      justifyContent: 'center',
    },
    photoPlaceholderText: {
      color: theme.colors.textMuted,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    playerName: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    sectionBlock: {
      backgroundColor: theme.colors.transparent,
      borderWidth: 0,
      marginBottom: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    segment: {
      alignItems: 'center',
      borderColor: theme.colors.divider,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      justifyContent: 'center',
      marginRight: 0,
      paddingHorizontal: 0,
      width: '31.8%',
    },
    segmentActive: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.accent,
    },
    segmentIdle: {
      backgroundColor: theme.colors.transparent,
    },
    segmentText: {
      alignSelf: 'center',
      fontSize: theme.fontSizes.xs,
      marginHorizontal: 0,
      textAlign: 'center',
    },
    segmentTextActive: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
    },
    segmentTextIdle: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
    },
    selectedAvatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: 32,
      height: 64,
      justifyContent: 'center',
      marginTop: theme.spacing.sm,
      overflow: 'hidden',
      padding: 3,
      width: 64,
    },
    selectedAvatarImage: {
      borderRadius: 29,
      height: 58,
      width: 58,
    },
    selectedContent: {
      alignItems: 'center',
    },
    selectedEmpty: {
      textAlign: 'center',
    },
    selectedSection: {
      marginBottom: theme.spacing.xl,
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      borderWidth: 0,
      padding: theme.spacing.md,
    },
    switchWrap: {
      marginHorizontal: theme.spacing.lg,
    },
  }) as const;
