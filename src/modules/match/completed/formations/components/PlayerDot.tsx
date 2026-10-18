// File: src/modules/match/completed/formations/components/PlayerDot.tsx
// Descrizione: Punto giocatore con numero, rating, nome e badge MVP/capitano
// Responsabilità: Componente presentazionale interattivo

// Import librerie di base
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ImageStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { EventIcon } from '@/shared/components/EventIcon';
import { Image } from '@/shared/components/SafeImage';
import { formatPlayerName } from '@/shared/utils/format';

import { mf } from '../i18n/register';
import type { PlayerEventIcon } from '../utils/formation';

export type PlayerDotProps = {
  id: string | number;
  number?: string | number | null | undefined;
  name: string;
  photo?: string | null | undefined;
  rating?: number | null | undefined;
  isMvp?: boolean | undefined;
  isCaptain?: boolean | undefined;
  team: 'home' | 'away';
  mirror?: boolean;
  fitToParent?: boolean;
  eventIcons?: PlayerEventIcon[] | undefined;
  onPress?: ((id: string | number, anchor?: { x: number; y: number }) => void) | undefined;
};

const getRatingColor = (
  rating: number | null | undefined,
  theme: ReturnType<typeof useAppTheme>,
) => {
  if (rating === null || rating === undefined) return theme.colors.textMuted;
  if (rating >= 8.5) return theme.colors.success;
  if (rating >= 7.0) return theme.colors.warning;
  if (rating >= 6.0) return theme.colors.info;
  if (rating > 0) return theme.colors.danger;
  return theme.colors.textMuted;
};

function getPlayerDotPresentation(
  rating: number | null | undefined,
  team: PlayerDotProps['team'],
  theme: ReturnType<typeof useAppTheme>,
) {
  const ratingValue = rating === null || rating === undefined ? null : Number(rating);
  const showRating = ratingValue !== null && ratingValue > 0;
  return {
    dotColor: team === 'home' ? theme.colors.info : theme.colors.danger,
    ratingColor: getRatingColor(ratingValue, theme),
    ratingLabel: showRating ? ratingValue.toFixed(1) : '-',
    showRating,
  } as const;
}

export function PlayerDot({
  id,
  number,
  name,
  photo,
  rating,
  isMvp,
  isCaptain,
  team,
  mirror,
  fitToParent,
  eventIcons,
  onPress,
}: PlayerDotProps) {
  const theme = useAppTheme();
  const dotSize = Math.round(theme.spacing['3xl'] * 1.18);
  const dotRadius = dotSize / 2;
  const { dotColor, ratingColor, ratingLabel, showRating } = getPlayerDotPresentation(
    rating,
    team,
    theme,
  );
  const nameWidth = Math.max(dotSize * 3, theme.spacing['8xl']);
  const mvpOffset = Math.round(dotSize * 0.5);
  const mvpSize = Math.max(theme.fontSizes.sm, Math.round(dotSize * 0.45));
  const eventIconsSorted = useMemo(
    () => (eventIcons ? [...eventIcons].sort((a, b) => a.minute - b.minute) : []),
    [eventIcons],
  );
  const styles = useMemo(
    () =>
      ({
        captainBadge: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.warning,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          top: -2,
          paddingHorizontal: 3,
          paddingVertical: 1,
          position: 'absolute',
          right: -2,
        },
        captainText: {
          color: theme.colors.warning,
          fontFamily: theme.fonts.bold,
          fontSize: Math.max(8, Math.round(theme.fontSizes.xs * 0.7)),
          letterSpacing: 0.4,
        },
        container: {
          alignItems: 'center',
          position: 'relative',
          width: fitToParent ? '100%' : undefined,
        },
        dot: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: dotColor,
          borderRadius: dotRadius,
          borderWidth: 2,
          height: dotSize,
          justifyContent: 'center',
          overflow: 'hidden',
          width: dotSize,
        },
        dotWrap: {
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
          position: 'relative',
        },
        eventIcon: { transform: [{ scale: 0.8 }] },
        eventIconsWrap: {
          flexDirection: 'column',
          gap: 3,
          position: 'absolute',
          right: -Math.max(6, Math.round(dotSize * 0.6)),
          bottom: -Math.max(6, Math.round(dotSize * 0.6)),
        },
        eventOverflow: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: Math.max(8, Math.round(theme.fontSizes.xs * 0.7)),
        },
        mirrored: { transform: [{ scaleX: -1 }] },
        mvp: {
          color: theme.colors.warning,
          fontSize: mvpSize,
          position: 'absolute',
          top: -mvpOffset,
        },
        name: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: Math.max(9, theme.fontSizes.xs - 2),
          marginTop: 2,
          maxWidth: fitToParent ? '100%' : undefined,
          textAlign: 'center',
          width: nameWidth,
        },
        number: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
        },
        numberBadge: {
          alignItems: 'center',
          backgroundColor: theme.colors.background,
          borderColor: dotColor,
          borderRadius: 999,
          borderWidth: 1,
          bottom: -5,
          height: 16,
          justifyContent: 'center',
          minWidth: 16,
          paddingHorizontal: 3,
          position: 'absolute',
          right: -4,
        },
        numberBadgeText: {
          color: theme.colors.white,
          fontFamily: theme.fonts.bold,
          fontSize: Math.max(7, theme.fontSizes.xs - 4),
          lineHeight: Math.max(9, theme.fontSizes.xs - 2),
        },
        ratingEmptyText: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: Math.max(9, theme.fontSizes.xs - 1),
        },
        ratingPill: {
          borderRadius: theme.radius.sm,
          marginTop: 3,
          paddingHorizontal: 5,
          paddingVertical: 1,
        },
        ratingPillEmpty: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
          marginTop: 3,
          paddingHorizontal: 5,
          paddingVertical: 1,
        },
        ratingPillText: {
          color: theme.colors.background,
          fontFamily: theme.fonts.bold,
          fontSize: Math.max(9, theme.fontSizes.xs - 1),
        },
        stack: { alignItems: 'center', width: fitToParent ? '100%' : undefined },
        avatarImage: {
          borderRadius: (dotSize - 5) / 2,
          height: dotSize - 5,
          width: dotSize - 5,
        } satisfies ImageStyle,
      }) as const,
    [dotColor, dotRadius, dotSize, fitToParent, mvpOffset, mvpSize, nameWidth, ratingColor, theme],
  );
  const visibleIcons = eventIconsSorted.slice(0, 2);
  const extraIcons = eventIconsSorted.length - visibleIcons.length;
  const accessibilityLabel = mf(
    'playerDot.accessibilityLabel',
    'Giocatore {{name}} (numero {{number}})',
    { name: formatPlayerName(name), number: number ?? '?' },
  );
  return (
    <Pressable
      style={styles.container}
      onPress={(event) => {
        const x = event?.nativeEvent?.pageX;
        const y = event?.nativeEvent?.pageY;
        if (typeof x === 'number' && typeof y === 'number') {
          onPress?.(id, { x, y });
        } else {
          onPress?.(id);
        }
      }}
      testID="PlayerDot"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !onPress }}
    >
      <View style={[styles.stack, mirror ? styles.mirrored : null]}>
        <View style={styles.dotWrap}>
          {isMvp ? <Text style={styles.mvp}>★</Text> : null}
          {eventIconsSorted.length > 0 ? (
            <View style={styles.eventIconsWrap}>
              {visibleIcons.map((item) => (
                <View key={item.key} style={styles.eventIcon}>
                  <EventIcon typeId={item.typeId} size="small" />
                </View>
              ))}
              {extraIcons > 0 ? <Text style={styles.eventOverflow}>+{extraIcons}</Text> : null}
            </View>
          ) : null}
          <View style={styles.dot}>
            {photo ? (
              <Image
                source={{ uri: photo }}
                style={styles.avatarImage}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : (
              <Text style={styles.number}>{number ?? '?'}</Text>
            )}
          </View>
          {photo ? (
            <View pointerEvents="none" style={styles.numberBadge}>
              <Text style={styles.numberBadgeText}>{number ?? '?'}</Text>
            </View>
          ) : null}
          {isCaptain ? (
            <View pointerEvents="none" style={styles.captainBadge}>
              <Text style={styles.captainText}>{mf('captain.short', 'C')}</Text>
            </View>
          ) : null}
        </View>
        {showRating ? (
          <View style={[styles.ratingPill, { backgroundColor: ratingColor }]}>
            <Text style={styles.ratingPillText}>{ratingLabel}</Text>
          </View>
        ) : (
          <View style={styles.ratingPillEmpty}>
            <Text style={styles.ratingEmptyText}>{ratingLabel}</Text>
          </View>
        )}
        <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
          {formatPlayerName(name)}
        </Text>
      </View>
    </Pressable>
  );
}
