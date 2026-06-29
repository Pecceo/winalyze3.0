// File: src/modules/team/formations/components/PlayerDot.tsx
// Descrizione: Dot giocatore con foto, anello colore reparto, badge numero/capitano e nome; naviga al profilo.
// Responsabilità: Presentazione singolo giocatore con a11y e press handler.
// Utilizzo: <PlayerDot id={player.id} number={player.number} name={player.name} photo={player.photo} accentColor={color} />

// Import librerie di base
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { useResponsiveDotSize } from '../hooks/useResponsiveDotSize';
import { tf } from '../i18n/register';
import { withAlpha } from '../utils/color';

type Props = {
  id: number | string;
  number: string | number;
  name: string;
  isPlaceholder?: boolean;
  size?: number;
  rowSize?: number;
  isCaptain?: boolean;
  labelWidth?: number;
  photo?: string | null;
  accentColor?: string;
};

type Styles = {
  avatarImage: ImageStyle;
  captainBadge: ViewStyle;
  captainText: TextStyle;
  dot: ViewStyle;
  dotPlaceholder: ViewStyle;
  dotWrap: ViewStyle;
  name: TextStyle;
  numberBadge: ViewStyle;
  numberBadgeText: TextStyle;
  touchable: ViewStyle;
  wrapper: ViewStyle;
};

type StyleParams = {
  dotSize: number;
  labelFontSize: number;
  resolvedLabelWidth: number;
  theme: ReturnType<typeof useAppTheme>;
};

const createStyles = ({
  dotSize,
  labelFontSize,
  resolvedLabelWidth,
  theme,
}: StyleParams): Styles => ({
  avatarImage: {
    borderRadius: (dotSize - 5) / 2,
    height: dotSize - 5,
    width: dotSize - 5,
  },
  captainBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.warning,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    position: 'absolute',
    right: -theme.spacing.xs,
    top: -theme.spacing.xs / 2,
    width: 22,
    zIndex: 3,
  },
  captainText: {
    color: theme.colors.warning,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.xs,
  },
  dot: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dotPlaceholder: {
    backgroundColor: theme.colors.surfaceAlt,
    borderColor: theme.colors.borderStrong,
    opacity: 0.55,
  },
  dotWrap: {
    alignItems: 'center',
    height: dotSize,
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
    width: dotSize,
  },
  name: {
    color: theme.colors.textPrimary,
    fontFamily: theme.fonts.semibold,
    fontSize: labelFontSize,
    left: '50%',
    position: 'absolute',
    textAlign: 'center',
    top: dotSize + 4,
    transform: [{ translateX: -resolvedLabelWidth / 2 }],
    width: resolvedLabelWidth,
  },
  numberBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
    borderWidth: 2,
    bottom: -theme.spacing.xs / 2,
    height: 26,
    justifyContent: 'center',
    minWidth: 26,
    paddingHorizontal: 5,
    position: 'absolute',
    right: -theme.spacing.xs,
    zIndex: 2,
  },
  numberBadgeText: {
    color: theme.colors.white,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.sm,
  },
  touchable: {
    borderRadius: dotSize / 2,
    overflow: 'visible',
  },
  wrapper: {
    alignItems: 'center',
    overflow: 'visible',
    position: 'relative',
    width: dotSize,
  },
});

// Nome e ruolo: PlayerDot — rappresentazione interattiva di un singolo giocatore.
// Quando viene usata: nelle righe della formazione per navigare al dettaglio giocatore.
// Note tecniche: include accessibilityLabel e sfrutta expo-router per la navigazione.
export function PlayerDot({
  id,
  number,
  name,
  isPlaceholder,
  size,
  rowSize,
  isCaptain,
  labelWidth,
  photo,
  accentColor,
}: Props) {
  const theme = useAppTheme();
  const responsiveSize = useResponsiveDotSize(36);
  const dotSize = size ?? responsiveSize;
  const disabled = Boolean(isPlaceholder);
  const hasPhoto = Boolean(photo) && !disabled;
  const ringColor = accentColor ?? theme.colors.white;
  const dotBackground = hasPhoto ? theme.colors.surfaceAlt : theme.colors.white;
  const density = rowSize ?? 1;
  const fallbackLabelWidth =
    density >= 5
      ? dotSize * 2.6
      : density === 4
        ? dotSize * 3
        : density === 3
          ? dotSize * 3.4
          : density === 2
            ? dotSize * 3.8
            : dotSize * 4.2;
  const resolvedLabelWidth = Math.max(dotSize * 2, labelWidth ?? fallbackLabelWidth);
  const labelFontSize = Math.max(11, Math.round(theme.fontSizes.xs * (density >= 5 ? 0.9 : 1)));
  // Handlers
  const handlePress = useCallback(() => {
    if (disabled) return;
    track('Team.Formations.PlayerOpened', {
      playerId: id,
      number,
      name: formatPlayerName(name),
    });
    router.push(`/player/${id}`);
  }, [disabled, id, number, name]);

  const styles = useMemo(
    () => createStyles({ dotSize, labelFontSize, resolvedLabelWidth, theme }),
    [dotSize, labelFontSize, resolvedLabelWidth, theme],
  );

  // Render JSX
  return (
    <View style={styles.wrapper}>
      <TouchableRipple
        accessibilityRole={disabled ? 'text' : 'button'}
        accessibilityLabel={
          disabled
            ? tf('a11y.placeholder', 'Posizione di formazione')
            : tf('a11y.playerLabel', '{{name}} numero {{number}}', {
                name: formatPlayerName(name),
                number,
              })
        }
        accessibilityHint={
          disabled ? undefined : tf('a11y.playerHint', 'Tocca per aprire il profilo del giocatore')
        }
        disabled={disabled}
        onPress={handlePress}
        style={styles.touchable}
      >
        <View style={styles.dotWrap}>
          <View
            style={[
              styles.dot,
              {
                width: dotSize,
                height: dotSize,
                borderColor: ringColor,
                backgroundColor: dotBackground,
              },
              disabled && styles.dotPlaceholder,
            ]}
          >
            {hasPhoto && photo ? (
              <Image
                source={{ uri: photo }}
                style={styles.avatarImage}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : null}
          </View>
          {!disabled ? (
            <View
              pointerEvents="none"
              style={[styles.numberBadge, { borderColor: withAlpha(ringColor, 0.9) }]}
            >
              <Text style={styles.numberBadgeText}>{String(number)}</Text>
            </View>
          ) : null}
          {!disabled && isCaptain ? (
            <View pointerEvents="none" style={styles.captainBadge}>
              <Text style={styles.captainText}>{tf('captain.short', 'C')}</Text>
            </View>
          ) : null}
        </View>
      </TouchableRipple>
      {!disabled && (
        <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
          {formatPlayerName(name)}
        </Text>
      )}
    </View>
  );
}
