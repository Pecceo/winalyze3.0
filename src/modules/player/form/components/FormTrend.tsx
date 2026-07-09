// File: src/modules/player/form/components/FormTrend.tsx
// Descrizione: Andamento della forma — barre dei voti recenti (altezza/colore per fascia) con pallino esito V/N/P.
// Responsabilità: Dare una lettura immediata della traiettoria; ogni barra apre il dettaglio partita.
// Utilizzo: Renderizzato in cima al FormHeader.

import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { TPlayerFormMatch } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { getMatchOutcome } from '../utils/outcome';
import { getRatingTierColor, type RatingTierPalette } from '../utils/rating';

const DEFAULT_MAX_BARS = 12;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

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

  const styles = StyleSheet.create({
    bar: { borderRadius: 3, minHeight: 4, width: 8 },
    barsRow: { alignItems: 'flex-end', flexDirection: 'row' },
    col: { alignItems: 'center', gap: theme.spacing.xs, paddingHorizontal: 2 },
    colScrollable: { width: 24 },
    dot: { borderRadius: theme.radius.pill, height: 7, width: 7 },
    fullWidthContent: { flexGrow: 1 },
    scrollContent: { paddingHorizontal: theme.spacing.xs },
    track: { alignItems: 'center', height: 58, justifyContent: 'flex-end', width: '100%' },
  });

  if (bars.length === 0) return null;

  const outcomeDotColor = (outcome: ReturnType<typeof getMatchOutcome>) => {
    if (outcome === 'win') return theme.colors.success;
    if (outcome === 'loss') return theme.colors.danger;
    if (outcome === 'draw') return theme.colors.textMuted;
    return withAlpha(theme.colors.textMuted, 0.4);
  };

  return (
    <View testID="player.form.trend">
      <ScrollView
        horizontal
        scrollEnabled={scrollable}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.barsRow,
          scrollable ? styles.scrollContent : styles.fullWidthContent,
        ]}
      >
        {bars.map((match) => {
          const rating = typeof match.rating === 'number' ? match.rating : null;
          const pct = rating && rating > 0 ? clamp(rating / 10, 0.08, 1) : 0.05;
          const barColor =
            rating && rating > 0 ? getRatingTierColor(rating, palette) : theme.colors.borderStrong;
          const outcome = getMatchOutcome(match, match.player_team_id ?? teamId);
          return (
            <Pressable
              key={match.id}
              style={[
                styles.col,
                scrollable ? styles.colScrollable : { width: `${100 / bars.length}%` },
              ]}
              onPress={() => onMatchPress?.(match)}
              accessibilityRole="button"
              accessibilityLabel={`${match.home_team?.name ?? ''} ${match.away_team?.name ?? ''}`.trim()}
              testID={`player.form.trend.bar.${match.id}`}
            >
              <View style={styles.track}>
                <View
                  style={[styles.bar, { height: `${pct * 100}%`, backgroundColor: barColor }]}
                />
              </View>
              <View style={[styles.dot, { backgroundColor: outcomeDotColor(outcome) }]} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
