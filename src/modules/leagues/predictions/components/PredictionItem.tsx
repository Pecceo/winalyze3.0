// File: src/modules/leagues/predictions/components/PredictionItem.tsx
// Description: Single prediction row used inside a fixture collapsible section.

import { Image } from 'expo-image';
import React, { memo, useState, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import type { PredictionCard } from '../types';

export interface PredictionItemProps {
  prediction: PredictionCard;
  teamLogoUri?: string;
  playerImageUri?: string;
}

export const PredictionItem = memo(function PredictionItem({
  prediction,
  teamLogoUri,
  playerImageUri,
}: PredictionItemProps) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const outcomeBadge =
    prediction.settledOutcome === 'win'
      ? '\u{1F7E2}'
      : prediction.settledOutcome === 'loss'
        ? '\u{1F534}'
        : prediction.settledOutcome === 'void'
          ? '\u26AA'
          : '';

  const styles = useMemo(() => {
    const next: {
      bullet: TextStyle;
      card: ViewStyle;
      headerRow: ViewStyle;
      headerMain: ViewStyle;
      playerImageWrap: ViewStyle;
      playerImage: ImageStyle;
      teamLogoPlain: ImageStyle;
      reasonRow: ViewStyle;
      toggleSymbol: TextStyle;
      reason: TextStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      bullet: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginRight: theme.spacing.xs,
        marginTop: 1,
      },
      card: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
      },
      headerMain: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
      },
      playerImageWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.white,
        borderColor: theme.colors.white,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: Math.max(theme.spacing.lg + theme.spacing.xs, 24),
        justifyContent: 'center',
        marginRight: theme.spacing.xs,
        overflow: 'hidden',
        padding: 2,
        width: Math.max(theme.spacing.lg + theme.spacing.xs, 24),
      },
      playerImage: {
        borderRadius: theme.radius.pill,
        height: Math.max(theme.spacing.lg, 20),
        width: Math.max(theme.spacing.lg, 20),
      },
      teamLogoPlain: {
        height: Math.max(theme.spacing.lg + theme.spacing.xs, 24),
        marginRight: theme.spacing.xs,
        width: Math.max(theme.spacing.lg + theme.spacing.xs, 24),
      },
      toggleSymbol: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        marginLeft: theme.spacing.sm,
      },
      reason: {
        color: theme.colors.textSecondary,
        flex: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
      },
      reasonRow: {
        alignItems: 'flex-start',
        flexDirection: 'row',
        marginTop: theme.spacing.xs,
      },
      subtitle: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.xs,
      },
      title: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.card} testID={`prediction-item-${prediction.id}`}>
      <TouchableRipple
        borderless
        onPress={() => setExpanded((previous) => !previous)}
        accessibilityRole="button"
        accessibilityLabel={`Toggle prediction details for ${prediction.title || prediction.id}`}
        accessibilityState={{ expanded: Boolean(expanded) }}
        testID={`prediction-item-toggle-${prediction.id}`}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerMain}>
            {playerImageUri ? (
              <View style={styles.playerImageWrap}>
                <Image
                  source={playerImageUri}
                  style={styles.playerImage}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            ) : teamLogoUri ? (
              <Image
                source={teamLogoUri}
                style={styles.teamLogoPlain}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ) : null}
            <Text style={styles.title}>
              {outcomeBadge ? `${outcomeBadge} ` : ''}
              {prediction.title}
            </Text>
          </View>
          <Text style={styles.toggleSymbol}>{expanded ? '-' : '+'}</Text>
        </View>
      </TouchableRipple>
      {expanded ? (
        <>
          <Text style={styles.subtitle}>{prediction.subtitle}</Text>
          {prediction.reasons.slice(0, 4).map((reason, index) => (
            <View key={`${prediction.id}-reason-${index}`} style={styles.reasonRow}>
              <Text style={styles.bullet}>{'\u2022'}</Text>
              <Text style={styles.reason}>{reason}</Text>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
});
