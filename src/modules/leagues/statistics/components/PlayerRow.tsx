// File: src/modules/leagues/statistics/components/PlayerRow.tsx
// Descrizione: Riga giocatore con avatar, nome, squadra e valore formato.
// Responsabilità: Presentazione compatta di un giocatore in classifica.
// Utilizzo: Usata nelle sezioni categoria e nel modal.

// Import librerie di base
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import helper/utilità (alias interni)
import { Text, useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

// Import componenti/moduli interni
import type { PlayerStat } from '../services/schemas';

export function PlayerRow({
  player,
  index,
  valueLabel,
  onPress,
  testID,
}: {
  player: PlayerStat;
  index: number;
  valueLabel: string;
  onPress: (id: string) => void;
  testID?: string;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const avatarSize = Math.round(theme.fontSizes.lg * 2);
    const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
    const avatarInnerSize = avatarSize - ringPadding * 2;
    const next: {
      avatarWrap: ViewStyle;
      avatar: ImageStyle;
      index: TextStyle;
      name: TextStyle;
      nameWrap: ViewStyle;
      row: ViewStyle;
      team: TextStyle;
      teamLogo: ImageStyle;
      teamWrap: ViewStyle;
      value: TextStyle;
    } = {
      avatarWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.white,
        borderRadius: Math.round(avatarSize / 2),
        height: avatarSize,
        justifyContent: 'center',
        marginLeft: theme.spacing.xs,
        marginRight: theme.spacing.sm,
        overflow: 'hidden',
        padding: ringPadding,
        width: avatarSize,
      },
      avatar: {
        borderRadius: Math.round(avatarInnerSize / 2),
        height: avatarInnerSize,
        width: avatarInnerSize,
      },
      index: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        width: Math.round(theme.fontSizes.md * 1.5),
      },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      nameWrap: { flex: 1 },
      row: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        flexDirection: 'row',
        marginBottom: theme.spacing.xs,
        padding: theme.spacing.sm,
      },
      team: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      teamLogo: {
        height: Math.max(12, theme.fontSizes.xs + 2),
        marginRight: theme.spacing.xs,
        width: Math.max(12, theme.fontSizes.xs + 2),
      },
      teamWrap: {
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: Math.max(2, Math.round(theme.spacing.xs / 2)),
      },
      value: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.row} accessibilityLabel={`Giocatore ${index + 1}`} testID={testID}>
      <Text style={styles.index}>{index + 1}</Text>
      <View style={styles.avatarWrap}>
        <Image source={{ uri: player.photo }} style={styles.avatar} contentFit="cover" />
      </View>
      <TouchableRipple
        style={styles.nameWrap}
        onPress={() => onPress(player.id)}
        accessibilityLabel={`Apri profilo di ${formatPlayerName(
          player.display_name || player.name || '',
        )}`}
      >
        <View>
          <Text style={styles.name}>
            {formatPlayerName(player.display_name || player.name || '')}
          </Text>
          <View style={styles.teamWrap}>
            <Image
              source={{ uri: player.team_logo }}
              style={styles.teamLogo}
              contentFit="contain"
            />
            <Text style={styles.team}>{player.team_name}</Text>
          </View>
        </View>
      </TouchableRipple>
      <Text style={styles.value}>{valueLabel}</Text>
    </View>
  );
}
