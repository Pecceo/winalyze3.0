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

// Import componenti/moduli interni
import { ls } from '../i18n/register';
import type { PlayerStat, StatisticsListItem, TeamStat } from '../services/schemas';
import { formatPlayerName } from '../utils/formatters';

type StatisticsRowProps = {
  item: StatisticsListItem;
  index: number;
  onPress: (id: string) => void;
  showImageRing?: boolean;
  testID?: string | undefined;
  valueLabel: string;
};

function StatisticsRow({
  item,
  index,
  valueLabel,
  onPress,
  showImageRing = false,
  testID,
}: StatisticsRowProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const avatarSize = Math.round(theme.fontSizes.lg * 2);
    const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
    const avatarInnerSize = avatarSize - ringPadding * 2;
    const next: {
      avatarWrap: ViewStyle;
      avatarWrapRing: ViewStyle;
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
        borderRadius: Math.round(avatarSize / 2),
        height: avatarSize,
        justifyContent: 'center',
        marginRight: theme.spacing.sm,
        width: avatarSize,
      },
      avatarWrapRing: {
        backgroundColor: theme.colors.white,
        overflow: 'hidden',
        padding: ringPadding,
      },
      avatar: {
        borderRadius: showImageRing ? Math.round(avatarInnerSize / 2) : 0,
        height: showImageRing ? avatarInnerSize : avatarSize,
        width: showImageRing ? avatarInnerSize : avatarSize,
      },
      index: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginRight: theme.spacing.xs,
        textAlign: 'center',
        width: Math.max(24, Math.round(theme.fontSizes.sm * 1.8)),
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
  }, [showImageRing, theme]);

  return (
    <View
      style={styles.row}
      accessibilityLabel={ls('rankedItem', 'Elemento classifica {{rank}}', { rank: index + 1 })}
      testID={testID}
    >
      <Text style={styles.index} numberOfLines={1} ellipsizeMode="clip">
        {index + 1}
      </Text>
      <View style={[styles.avatarWrap, showImageRing ? styles.avatarWrapRing : null]}>
        <Image
          source={{ uri: item.imageUri }}
          style={styles.avatar}
          contentFit={showImageRing ? 'cover' : 'contain'}
        />
      </View>
      <TouchableRipple
        style={styles.nameWrap}
        onPress={() => onPress(item.id)}
        accessibilityLabel={ls('openDetails', 'Apri dettagli di {{name}}', { name: item.label })}
      >
        <View>
          <Text style={styles.name}>{item.label}</Text>
          {item.secondaryLabel ? (
            <View style={styles.teamWrap}>
              {item.secondaryImageUri ? (
                <Image
                  source={{ uri: item.secondaryImageUri }}
                  style={styles.teamLogo}
                  contentFit="contain"
                />
              ) : null}
              <Text style={styles.team}>{item.secondaryLabel}</Text>
            </View>
          ) : null}
        </View>
      </TouchableRipple>
      <Text style={styles.value}>{valueLabel}</Text>
    </View>
  );
}

function toPlayerListItem(player: PlayerStat): StatisticsListItem {
  return {
    entity: 'player',
    id: player.id,
    imageUri: player.photo,
    label: formatPlayerName(player.display_name || player.name || ''),
    secondaryImageUri: player.team_logo,
    secondaryLabel: player.team_name,
    value: player.value,
  };
}

function toTeamListItem(team: TeamStat): StatisticsListItem {
  return {
    entity: 'team',
    id: team.id,
    imageUri: team.logo,
    label: team.name,
    value: team.value,
  };
}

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
  testID?: string | undefined;
}) {
  return (
    <StatisticsRow
      item={toPlayerListItem(player)}
      index={index}
      valueLabel={valueLabel}
      onPress={onPress}
      showImageRing
      testID={testID}
    />
  );
}

export function TeamRow({
  index,
  onPress,
  team,
  testID,
  valueLabel,
}: {
  index: number;
  onPress: (id: string) => void;
  team: TeamStat;
  testID?: string | undefined;
  valueLabel: string;
}) {
  return (
    <StatisticsRow
      item={toTeamListItem(team)}
      index={index}
      valueLabel={valueLabel}
      onPress={onPress}
      testID={testID}
    />
  );
}
