// File: src/modules/leagues/statistics/components/Leaderboard.tsx
// Descrizione: Classifica di categoria: podio top-3 con medaglie + righe 4-N con barra
//   proporzionale al valore del leader.
// Responsabilità: Presentazionale puro su item normalizzati.
// Utilizzo: <Leaderboard items={...} format={...} onItemPress={...} />

import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { ls } from '../i18n/register';

// Colori medaglie (oro = warning del tema; argento/bronzo costanti dedicate).
const MEDAL_SILVER = '#C0C5CE';
const MEDAL_BRONZE = '#C08A5A';

export type LeaderboardItem = {
  id: string;
  label: string;
  subLabel?: string | null;
  imageUri: string;
  value: number;
};

export type LeaderboardProps = {
  items: LeaderboardItem[];
  format: (v: number) => string;
  onItemPress: (id: string) => void;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
  emptyTitle?: string | undefined;
  emptySubtitle?: string | undefined;
  insufficientSample?: boolean | undefined;
  onShowMore?: (() => void) | undefined;
  showMoreLabel?: string | undefined;
  showMoreAccessibilityLabel?: string | undefined;
  testID?: string | undefined;
};

type EmptyStyles = {
  empty: ViewStyle;
  emptySubtitle: TextStyle;
  emptyText: TextStyle;
  retryWrap: ViewStyle;
};

function buildPodiumOrder(items: LeaderboardItem[]) {
  const podium = items.slice(0, 3);
  const order: Array<{ item: LeaderboardItem; rank: number }> = [];
  if (podium[1]) order.push({ item: podium[1], rank: 2 });
  if (podium[0]) order.push({ item: podium[0], rank: 1 });
  if (podium[2]) order.push({ item: podium[2], rank: 3 });
  return order;
}

function medalFor(rank: number, gold: string): string {
  if (rank === 1) return gold;
  if (rank === 2) return MEDAL_SILVER;
  return MEDAL_BRONZE;
}

const noop = () => undefined;

function EmptyLeaderboard({
  emptySubtitle,
  emptyTitle,
  failed,
  onRetry,
  styles,
  testID,
}: {
  emptySubtitle?: string;
  emptyTitle?: string;
  failed: boolean;
  onRetry?: () => void;
  styles: EmptyStyles;
  testID?: string;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.empty} testID={testID}>
      <Text style={styles.emptyText}>
        {failed
          ? ls('categoryError', 'Impossibile caricare questa categoria al momento')
          : (emptyTitle ?? ls('empty', 'Nessun dato disponibile'))}
      </Text>
      {!failed && emptySubtitle ? <Text style={styles.emptySubtitle}>{emptySubtitle}</Text> : null}
      {failed ? (
        <View style={styles.retryWrap}>
          <Button
            mode="text"
            onPress={onRetry ?? noop}
            accessibilityLabel={ls('retryCategory', 'Riprova categoria')}
            testID="retry-category"
            textColor={theme.colors.textPrimary}
          >
            {t('common.retry', 'Riprova')}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

function PodiumSpot({
  item,
  rank,
  format,
  onItemPress,
  medalColor,
  big,
}: {
  item: LeaderboardItem;
  rank: number;
  format: (v: number) => string;
  onItemPress: (id: string) => void;
  medalColor: string;
  big: boolean;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const avatarSize = big ? 64 : 52;
    const logoSize = Math.round(avatarSize * 0.72);
    const badgeSize = big ? 22 : 20;
    const next: {
      avatar: ImageStyle;
      avatarWrap: ViewStyle;
      badge: ViewStyle;
      badgeText: TextStyle;
      label: TextStyle;
      spot: ViewStyle;
      spotContent: ViewStyle;
      sub: TextStyle;
      value: TextStyle;
    } = {
      avatar: {
        borderRadius: Math.round(logoSize / 2),
        height: logoSize,
        width: logoSize,
      },
      avatarWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: medalColor,
        borderRadius: Math.round(avatarSize / 2),
        borderWidth: big ? 2.5 : 2,
        height: avatarSize,
        justifyContent: 'center',
        overflow: 'hidden',
        width: avatarSize,
      },
      badge: {
        alignItems: 'center',
        backgroundColor: medalColor,
        borderRadius: Math.round(badgeSize / 2),
        height: badgeSize,
        justifyContent: 'center',
        marginTop: -Math.round(badgeSize / 2),
        width: badgeSize,
      },
      badgeText: {
        color: theme.colors.background,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      label: {
        color: theme.colors.textPrimary,
        fontFamily: big ? theme.fonts.semibold : theme.fonts.medium,
        fontSize: big ? theme.fontSizes.sm : theme.fontSizes.xs,
        marginTop: 2,
        textAlign: 'center',
      },
      spot: { alignItems: 'center', flex: 1, flexBasis: 0, minWidth: 0 },
      spotContent: { alignItems: 'center', minWidth: 0, width: '100%' },
      sub: {
        color: theme.colors.textMuted,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        textAlign: 'center',
      },
      value: {
        color: medalColor,
        fontFamily: theme.fonts.bold,
        fontSize: big ? theme.fontSizes.lg : theme.fontSizes.md,
        marginTop: 2,
      },
    };
    return next;
  }, [big, medalColor, theme]);

  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityLabel={`${rank}: ${item.label}`}
      onPress={() => onItemPress(item.id)}
      style={styles.spot}
      testID={`league.statistics.podium.${rank}`}
    >
      <View style={styles.spotContent} testID={`league.statistics.podium.${rank}.content`}>
        <View style={styles.avatarWrap}>
          <Image
            source={{ uri: item.imageUri }}
            style={styles.avatar}
            contentFit="contain"
            testID={`league.statistics.podium.${rank}.image`}
          />
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{rank}</Text>
        </View>
        <Text style={styles.value} testID={`league.statistics.podium.${rank}.value`}>
          {format(item.value)}
        </Text>
        <Text
          style={styles.label}
          numberOfLines={1}
          testID={`league.statistics.podium.${rank}.label`}
        >
          {item.label}
        </Text>
        {item.subLabel ? (
          <Text style={styles.sub} numberOfLines={1}>
            {item.subLabel}
          </Text>
        ) : null}
      </View>
    </TouchableRipple>
  );
}

export const Leaderboard = memo(function Leaderboard({
  items,
  format,
  onItemPress,
  loading = false,
  failed = false,
  onRetry,
  emptyTitle,
  emptySubtitle,
  insufficientSample = false,
  onShowMore,
  showMoreLabel,
  showMoreAccessibilityLabel,
  testID,
}: LeaderboardProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      barFill: ViewStyle;
      empty: ViewStyle;
      emptySubtitle: TextStyle;
      emptyText: TextStyle;
      podiumRow: ViewStyle;
      showMoreWrap: ViewStyle;
      retryWrap: ViewStyle;
      row: ViewStyle;
      rowAvatar: ImageStyle;
      rowContent: ViewStyle;
      rowLabel: TextStyle;
      rowLabelWrap: ViewStyle;
      rowRank: TextStyle;
      rowSub: TextStyle;
      rowValue: TextStyle;
      skeletonRow: ViewStyle;
      wrap: ViewStyle;
    } = {
      barFill: {
        backgroundColor: theme.colors.accent,
        bottom: 0,
        left: 0,
        opacity: 0.09,
        position: 'absolute',
        top: 0,
      },
      empty: {
        alignItems: 'center',
        backgroundColor: insufficientSample ? theme.colors.transparent : theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        padding: theme.spacing.md,
      },
      emptySubtitle: {
        color: theme.colors.textSecondary,
        fontSize: insufficientSample ? theme.fontSizes.sm : theme.fontSizes.xs,
        marginTop: theme.spacing.xs,
        textAlign: 'center',
      },
      emptyText: {
        color: theme.colors.textSecondary,
        fontSize: insufficientSample ? theme.fontSizes.md : theme.fontSizes.sm,
      },
      podiumRow: {
        alignItems: 'flex-end',
        alignSelf: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        paddingHorizontal: theme.spacing.xs,
        width: '100%',
      },
      showMoreWrap: { alignItems: 'center', marginTop: theme.spacing.sm },
      retryWrap: { alignItems: 'center', marginTop: theme.spacing.xs },
      row: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: Math.max(4, Math.round(theme.spacing.xs)),
        overflow: 'hidden',
        position: 'relative',
      },
      rowAvatar: {
        borderRadius: 14,
        height: 28,
        width: 28,
      },
      rowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm + 1,
      },
      rowLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      rowLabelWrap: { flex: 1, minWidth: 0 },
      rowRank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
        width: 20,
      },
      rowSub: {
        color: theme.colors.textMuted,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
      },
      rowValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      skeletonRow: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        height: Math.round(theme.fontSizes.lg * 2.4),
        marginBottom: theme.spacing.xs,
        opacity: 0.6,
      },
      wrap: {},
    };
    return next;
  }, [insufficientSample, theme]);
  const emptyStyles = useMemo<EmptyStyles>(
    () => ({
      empty: styles.empty,
      emptySubtitle: styles.emptySubtitle,
      emptyText: styles.emptyText,
      retryWrap: styles.retryWrap,
    }),
    [styles],
  );

  if (loading) {
    return (
      <View testID={testID}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View
            key={`s-${i}`}
            style={styles.skeletonRow}
            accessibilityLabel={ls('skeletonRow', 'Caricamento riga giocatore')}
          />
        ))}
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyLeaderboard
        {...(emptySubtitle === undefined ? {} : { emptySubtitle })}
        {...(emptyTitle === undefined ? {} : { emptyTitle })}
        failed={failed}
        {...(onRetry === undefined ? {} : { onRetry })}
        styles={emptyStyles}
        {...(testID === undefined ? {} : { testID })}
      />
    );
  }

  const rest = items.slice(3);
  const leaderValue = items[0]?.value ?? 0;
  // Ordine visivo del podio: 2° — 1° — 3°
  const podiumOrder = buildPodiumOrder(items);

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.podiumRow}>
        {podiumOrder.map(({ item, rank }) => (
          <PodiumSpot
            key={item.id}
            item={item}
            rank={rank}
            format={format}
            onItemPress={onItemPress}
            medalColor={medalFor(rank, theme.colors.warning)}
            big={rank === 1}
          />
        ))}
      </View>

      {rest.map((item, index) => {
        const ratio = leaderValue > 0 ? Math.max(0, Math.min(1, item.value / leaderValue)) : 0;
        const barWidth: ViewStyle = { width: `${Math.round(ratio * 100)}%` };
        const barStyle = [styles.barFill, barWidth];
        return (
          <View key={item.id} style={styles.row}>
            <TouchableRipple
              accessibilityRole="button"
              accessibilityLabel={`${index + 4}: ${item.label}`}
              onPress={() => onItemPress(item.id)}
              testID={`league.statistics.row.${item.id}`}
            >
              <View style={styles.rowContent}>
                <View pointerEvents="none" style={barStyle} />
                <Text style={styles.rowRank}>{index + 4}</Text>
                <Image
                  source={{ uri: item.imageUri }}
                  style={styles.rowAvatar}
                  contentFit="cover"
                />
                <View style={styles.rowLabelWrap}>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {item.subLabel ? (
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {item.subLabel}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.rowValue}>{format(item.value)}</Text>
              </View>
            </TouchableRipple>
          </View>
        );
      })}

      {onShowMore && showMoreLabel ? (
        <View style={styles.showMoreWrap}>
          <Button
            mode="text"
            onPress={onShowMore}
            accessibilityLabel={showMoreAccessibilityLabel ?? showMoreLabel}
            testID="league.statistics.show-more"
            textColor={theme.colors.textPrimary}
          >
            {showMoreLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
});

Leaderboard.displayName = 'Leaderboard';
