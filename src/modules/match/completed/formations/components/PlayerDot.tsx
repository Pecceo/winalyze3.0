// File: src/modules/match/completed/formations/components/PlayerDot.tsx
// Descrizione: Punto giocatore con numero, rating, nome e badge MVP/capitano
// Responsabilità: Componente presentazionale interattivo

// Import librerie di base
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { EventIcon } from '@/shared/components/EventIcon';
import { formatPlayerName } from '@/shared/utils/format';

import { mf } from '../i18n/register';
import type { PlayerEventIcon } from '../utils/formation';

export type PlayerDotProps = {
  id: string | number;
  number?: string | number | null | undefined;
  name: string;
  rating?: number | null | undefined;
  isMvp?: boolean | undefined;
  isCaptain?: boolean | undefined;
  team: 'home' | 'away';
  mirror?: boolean;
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

export function PlayerDot({
  id,
  number,
  name,
  rating,
  isMvp,
  isCaptain,
  team,
  mirror,
  eventIcons,
  onPress,
}: PlayerDotProps) {
  const theme = useAppTheme();
  const dotSize = theme.spacing['3xl'];
  const dotRadius = dotSize / 2;
  const ratingValue = rating !== null && rating !== undefined ? Number(rating) : null;
  const ratingLabel = ratingValue && ratingValue > 0 ? ratingValue.toFixed(1) : '-';
  const ratingColor = getRatingColor(ratingValue, theme);
  const dotColor = team === 'home' ? theme.colors.info : theme.colors.danger;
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
          bottom: -2,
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
        container: { alignItems: 'center', position: 'relative' },
        dot: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: dotColor,
          borderRadius: dotRadius,
          borderWidth: 2,
          height: dotSize,
          justifyContent: 'center',
          width: dotSize,
        },
        dotWrap: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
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
        mirroredText: { transform: [{ scaleX: -1 }] },
        mvp: {
          color: theme.colors.warning,
          fontSize: mvpSize,
          position: 'absolute',
          top: -mvpOffset,
        },
        name: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginTop: 2,
          textAlign: 'center',
          width: nameWidth,
        },
        number: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
        },
        rating: {
          color: ratingColor,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginTop: 2,
        },
        stack: { alignItems: 'center' },
      }) as const,
    [dotColor, dotRadius, dotSize, mvpOffset, mvpSize, nameWidth, ratingColor, theme],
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
          {isMvp ? <Text style={[styles.mvp, mirror ? styles.mirroredText : null]}>★</Text> : null}
          {eventIconsSorted.length > 0 ? (
            <View style={styles.eventIconsWrap}>
              {visibleIcons.map((item, index) => (
                <View key={`event-${index}-${item.typeId}`} style={styles.eventIcon}>
                  <EventIcon typeId={item.typeId} size="small" />
                </View>
              ))}
              {extraIcons > 0 ? (
                <Text style={[styles.eventOverflow, mirror ? styles.mirroredText : null]}>
                  +{extraIcons}
                </Text>
              ) : null}
            </View>
          ) : null}
          <View style={styles.dot}>
            <Text style={[styles.number, mirror ? styles.mirroredText : null]}>
              {number ?? '?'}
            </Text>
            {isCaptain ? (
              <View style={styles.captainBadge}>
                <Text style={[styles.captainText, mirror ? styles.mirroredText : null]}>
                  {mf('captain.short', 'C')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        <Text style={[styles.rating, mirror ? styles.mirroredText : null]}>{ratingLabel}</Text>
        <Text
          style={[styles.name, mirror ? styles.mirroredText : null]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {formatPlayerName(name)}
        </Text>
      </View>
    </Pressable>
  );
}
