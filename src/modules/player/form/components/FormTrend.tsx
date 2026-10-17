// File: src/modules/player/form/components/FormTrend.tsx
// Descrizione: Andamento della forma — barre dei voti recenti (altezza/colore per fascia) con pallino esito V/N/P.
// Responsabilità: Dare una lettura immediata della traiettoria; ogni barra apre il dettaglio partita.
// Utilizzo: Renderizzato in cima al FormHeader.

import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ListRenderItemInfo, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { TPlayerFormMatch } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { getMatchOutcome } from '../utils/outcome';
import { getRatingTierColor, type RatingTierPalette } from '../utils/rating';

const DEFAULT_MAX_BARS = 12;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type TrendStyles = ReturnType<typeof createStyles>;

const FormTrendBar = memo(function FormTrendBar({
  columnStyle,
  match,
  onMatchPress,
  palette,
  styles,
  teamId,
}: {
  columnStyle: ViewStyle;
  match: TPlayerFormMatch;
  onMatchPress?: (match: TPlayerFormMatch) => void;
  palette: RatingTierPalette;
  styles: TrendStyles;
  teamId: string | number;
}) {
  const theme = useAppTheme();
  const rating = typeof match.rating === 'number' ? match.rating : null;
  const pct = rating && rating > 0 ? clamp(rating / 10, 0.08, 1) : 0.05;
  const barColor =
    rating && rating > 0 ? getRatingTierColor(rating, palette) : theme.colors.borderStrong;
  const outcome = getMatchOutcome(match, match.player_team_id ?? teamId);
  const dotColor =
    outcome === 'win'
      ? theme.colors.success
      : outcome === 'loss'
        ? theme.colors.danger
        : outcome === 'draw'
          ? theme.colors.textMuted
          : withAlpha(theme.colors.textMuted, 0.4);
  const barStyle = useMemo<ViewStyle>(
    () => ({ backgroundColor: barColor, height: `${pct * 100}%` }),
    [barColor, pct],
  );
  const dotStyle = useMemo<ViewStyle>(() => ({ backgroundColor: dotColor }), [dotColor]);
  const handlePress = useCallback(() => onMatchPress?.(match), [match, onMatchPress]);

  return (
    <Pressable
      style={[styles.col, columnStyle]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${match.home_team?.name ?? ''} ${match.away_team?.name ?? ''}`.trim()}
      testID={`player.form.trend.bar.${match.id}`}
    >
      <View style={styles.track}>
        <View style={[styles.bar, barStyle]} />
      </View>
      <View style={[styles.dot, dotStyle]} />
    </Pressable>
  );
});

export function FormTrend({
  matches,
  teamId,
  onMatchPress,
  maxBars = DEFAULT_MAX_BARS,
}: {
  matches: TPlayerFormMatch[];
  teamId: string | number;
  onMatchPress?: (match: TPlayerFormMatch) => void;
  maxBars?: number | null;
}) {
  const theme = useAppTheme();
  const palette = useMemo<RatingTierPalette>(
    () => ({
      muted: theme.colors.textMuted,
      success: theme.colors.success,
      warning: theme.colors.warning,
      info: theme.colors.info,
      danger: theme.colors.danger,
    }),
    [theme],
  );

  // matches arriva ordinato desc (più recente prima): visualizzo in ordine cronologico.
  const bars = useMemo(
    () => (maxBars === null ? matches.slice().reverse() : matches.slice(0, maxBars).reverse()),
    [matches, maxBars],
  );
  const scrollable = maxBars === null && bars.length > DEFAULT_MAX_BARS;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const columnStyle = useMemo<ViewStyle>(
    () =>
      scrollable
        ? styles.colScrollable
        : { width: `${100 / Math.max(1, bars.length)}%` as `${number}%` },
    [bars.length, scrollable, styles.colScrollable],
  );
  const contentStyle = useMemo(
    () => [styles.barsRow, scrollable ? styles.scrollContent : styles.fullWidthContent],
    [scrollable, styles],
  );
  const renderBar = useCallback(
    ({ item }: ListRenderItemInfo<TPlayerFormMatch>) => (
      <FormTrendBar
        columnStyle={columnStyle}
        match={item}
        onMatchPress={onMatchPress}
        palette={palette}
        styles={styles}
        teamId={teamId}
      />
    ),
    [columnStyle, onMatchPress, palette, styles, teamId],
  );

  if (bars.length === 0) return null;

  return (
    <View testID="player.form.trend">
      <FlatList
        data={bars}
        horizontal
        keyExtractor={(match) => String(match.id)}
        renderItem={renderBar}
        scrollEnabled={scrollable}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={contentStyle}
      />
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    bar: { borderRadius: 3, minHeight: 4, width: 8 },
    barsRow: { alignItems: 'flex-end', flexDirection: 'row' },
    col: { alignItems: 'center', gap: theme.spacing.xs, paddingHorizontal: 2 },
    colScrollable: { width: 24 },
    dot: { borderRadius: theme.radius.pill, height: 7, width: 7 },
    fullWidthContent: { flexGrow: 1 },
    scrollContent: { paddingHorizontal: theme.spacing.xs },
    track: { alignItems: 'center', height: 58, justifyContent: 'flex-end', width: '100%' },
  }) as const;
