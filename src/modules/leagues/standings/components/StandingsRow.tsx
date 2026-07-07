// File: src/modules/leagues/standings/components/StandingsRow.tsx
// Descrizione: Riga della tabella classifica (estratta) con memo personalizzato.
// Responsabilità: Render di una singola riga, gestione press, ottimizzazione re-render.

import { Image } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { getStandingsLayout } from '../constants/layout';
import type { ViewMode } from '../hooks/useStandings';
import type { Standing } from '../services/schemas';
import { formatGoalDifference } from '../utils/formatters';
import { getFormDots } from '../utils/formDots';
import { resolveStandingPosition } from '../utils/position';

import { StandingRankBadge } from './StandingRankBadge';

export interface StandingsRowProps {
  item: Standing;
  index: number;
  viewMode: ViewMode;
  onPress: (teamId: string) => void;
  onRulePress?: (rule: { color: string; label: string; textColor: string }) => void;
  layout?: ReturnType<typeof getStandingsLayout>;
}

function StandingsRowInner({
  item,
  index,
  onPress,
  onRulePress,
  viewMode,
  layout,
}: StandingsRowProps) {
  const theme = useAppTheme();
  const resolvedLayout = useMemo(() => layout ?? getStandingsLayout(theme), [layout, theme]);
  const styles = useMemo(() => {
    const layout = resolvedLayout;
    const paddingHorizontal = theme.spacing.xs;
    const rowPaddingVertical = layout.row.paddingVertical;
    const numberFontSize = theme.fontSizes.xs;
    const teamFontSize = theme.fontSizes.sm;
    const teamNameWidth = Math.max(0, layout.col.team - layout.logo.size - theme.spacing.xs);
    const next: {
      bodyRow: ViewStyle;
      cellSmall: TextStyle;
      cellSmallBold: TextStyle;
      dot: ViewStyle;
      dotDefault: ViewStyle;
      dotDraw: ViewStyle;
      dotLoss: ViewStyle;
      dotWin: ViewStyle;
      dotsRow: ViewStyle;
      formCell: ViewStyle;
      logo: ImageStyle;
      rowContent: ViewStyle;
      teamName: TextStyle;
      teamRow: ViewStyle;
    } = {
      bodyRow: {
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        height: layout.row.height,
        paddingHorizontal,
        paddingVertical: rowPaddingVertical,
      },
      cellSmall: {
        color: theme.colors.textSecondary,
        fontSize: numberFontSize,
        textAlign: 'center',
        width: layout.col.small,
      },
      cellSmallBold: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: numberFontSize,
      },
      dot: {
        borderRadius: layout.dot.radius,
        height: layout.dot.size,
        width: layout.dot.size,
      },
      dotDefault: { backgroundColor: theme.colors.textMuted },
      dotDraw: { backgroundColor: theme.colors.warning },
      dotLoss: { backgroundColor: theme.colors.danger },
      dotWin: { backgroundColor: theme.colors.success },
      dotsRow: { flexDirection: 'row', gap: layout.gap.xs },
      formCell: { alignItems: 'center', width: layout.col.form },
      logo: {
        flexShrink: 0,
        height: layout.logo.size,
        marginRight: theme.spacing.xs,
        width: layout.logo.size,
      },
      rowContent: { alignItems: 'center', flexDirection: 'row' },
      teamName: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.medium,
        fontSize: teamFontSize,
        maxWidth: teamNameWidth,
        minWidth: 0,
        width: teamNameWidth,
      },
      teamRow: {
        alignItems: 'center',
        flexDirection: 'row',
        overflow: 'hidden',
        width: layout.col.team,
      },
    };

    return next;
  }, [resolvedLayout, theme]);

  // Nota: con massimo ~20 squadre l'allocazione di piccole array di stile per i dot è trascurabile.
  const formDots = useMemo(() => getFormDots(item.form ?? null), [item.form]);
  const officialPosition = resolveStandingPosition(item, index);

  return (
    <TouchableRipple
      key={item.team_id}
      testID={`row-${index}`}
      accessibilityRole="button"
      accessibilityLabel={`Riga ${officialPosition}: ${item.team?.name ?? 'Squadra'}; Giocate ${
        item.played
      }; Punti ${item.points}`}
      style={styles.bodyRow}
      onPress={() => onPress(item.team_id)}
    >
      <View style={styles.rowContent} testID={`standings.row.${item.team_id}`}>
        <StandingRankBadge
          rank={officialPosition}
          ruleTypeId={item.standing_rule_type_id ?? null}
          width={resolvedLayout.col.rank}
          {...(onRulePress ? { onRulePress } : {})}
        />
        <View style={styles.teamRow}>
          <Image
            source={item.team?.logo ? { uri: item.team.logo } : null}
            style={styles.logo}
            contentFit="cover"
          />
          <Text style={styles.teamName} numberOfLines={1} ellipsizeMode="tail">
            {item.team?.name}
          </Text>
        </View>
        <Text style={styles.cellSmall}>{item.played}</Text>
        <Text style={styles.cellSmall}>{item.won}</Text>
        <Text style={styles.cellSmall}>{item.draw}</Text>
        <Text style={styles.cellSmall}>{item.lost}</Text>
        {viewMode === 'full' && (
          <>
            <Text style={styles.cellSmall}>{item.goals_for}</Text>
            <Text style={styles.cellSmall}>{item.goals_against}</Text>
            <Text style={styles.cellSmall}>{formatGoalDifference(item.goalDifference)}</Text>
            <View
              style={styles.formCell}
              accessibilityLabel={`Forma: ultimi ${formDots.length} risultati`}
            >
              <View style={styles.dotsRow}>
                {formDots.map((d) => {
                  const dotVariant =
                    d.result === 'W'
                      ? styles.dotWin
                      : d.result === 'D'
                        ? styles.dotDraw
                        : d.result === 'L'
                          ? styles.dotLoss
                          : styles.dotDefault;
                  return <View key={d.key} style={[styles.dot, dotVariant]} />;
                })}
              </View>
            </View>
          </>
        )}
        <Text style={[styles.cellSmall, styles.cellSmallBold]}>{item.points}</Text>
      </View>
    </TouchableRipple>
  );
}

export const StandingsRow = memo(StandingsRowInner, (prev, next) => {
  // Evita re-render se dati, indice e viewMode invariati
  const a = prev.item;
  const b = next.item;
  return (
    prev.index === next.index &&
    prev.viewMode === next.viewMode &&
    prev.onRulePress === next.onRulePress &&
    a.team_id === b.team_id &&
    a.points === b.points &&
    a.played === b.played &&
    a.won === b.won &&
    a.draw === b.draw &&
    a.lost === b.lost &&
    a.goals_for === b.goals_for &&
    a.goals_against === b.goals_against &&
    a.goalDifference === b.goalDifference &&
    a.position === b.position &&
    a.form === b.form &&
    a.standing_rule_type_id === b.standing_rule_type_id &&
    (a.team?.name ?? '') === (b.team?.name ?? '') &&
    (a.team?.logo ?? null) === (b.team?.logo ?? null)
  );
});
StandingsRow.displayName = 'StandingsRow';
