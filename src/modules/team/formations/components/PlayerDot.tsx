// File: src/modules/team/formations/components/PlayerDot.tsx
// Descrizione: Punto giocatore con numero e nome, navigazione al profilo.
// Responsabilità: Presentazione singolo giocatore con a11y e press handler.
// Utilizzo: <PlayerDot id={player.id} number={player.number} name={player.name} />

// Import librerie di base
import { router } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { useResponsiveDotSize } from '../hooks/useResponsiveDotSize';
import { tf } from '../i18n/register';

type Props = {
  id: number | string;
  number: string | number;
  name: string;
  isPlaceholder?: boolean;
  size?: number;
  rowSize?: number;
  isCaptain?: boolean;
  labelWidth?: number;
};

type Styles = {
  captainBadge: ViewStyle;
  captainText: TextStyle;
  dot: ViewStyle;
  dotPlaceholder: ViewStyle;
  dotWrap: ViewStyle;
  name: TextStyle;
  number: TextStyle;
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
  captainBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.warning,
    borderRadius: 999,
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
  dot: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.white,
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
  },
  dotPlaceholder: {
    backgroundColor: theme.colors.surfaceAlt,
    borderColor: theme.colors.borderStrong,
    opacity: 0.55,
  },
  dotWrap: { alignItems: 'center', justifyContent: 'center' },
  name: {
    color: theme.colors.textPrimary,
    fontSize: labelFontSize,
    fontWeight: '500',
    left: '50%',
    position: 'absolute',
    textAlign: 'center',
    top: dotSize + 4,
    transform: [{ translateX: -resolvedLabelWidth / 2 }],
    width: resolvedLabelWidth,
  },
  number: {
    color: theme.colors.black,
    fontSize: theme.fontSizes.sm,
    fontWeight: '700',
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
}: Props) {
  const theme = useAppTheme();
  const responsiveSize = useResponsiveDotSize(36);
  const dotSize = size ?? responsiveSize;
  const disabled = Boolean(isPlaceholder);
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
        style={styles.dotWrap}
      >
        <View
          style={[
            styles.dot,
            disabled && styles.dotPlaceholder,
            { width: dotSize, height: dotSize },
          ]}
        >
          {!disabled && <Text style={styles.number}>{String(number)}</Text>}
          {!disabled && isCaptain && (
            <View style={styles.captainBadge}>
              <Text style={styles.captainText}>{tf('captain.short', 'C')}</Text>
            </View>
          )}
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
