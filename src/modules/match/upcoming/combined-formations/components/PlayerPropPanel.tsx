// File: src/modules/match/upcoming/combined-formations/components/PlayerPropPanel.tsx
// Descrizione: Pannello props del giocatore selezionato: λ attesa, probabilità Poisson,
//   hit-rate empirico con barre forma e lista duelli di zona.
// Responsabilità: Presentazionale puro; riceve i valori già calcolati dal modello.
// Utilizzo: Sotto il campo nella CombinedFormationsScreen quando c'è una selezione.

import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatPlayerName } from '@/shared/utils/format';

import type { DuelEntry } from '../hooks/useCombinedFormations';
import { cf } from '../i18n/register';
import type { PlayerView } from '../types';
import { metricLabel } from '../utils/metricLabel';
import type { DuelMetric, PlayerMetricProps, PositionGroup } from '../utils/propsModel';

const SPARK_MAX_HEIGHT = 22;
const SPARK_MIN_HEIGHT = 4;

function roleLabel(group: PositionGroup | null): string | null {
  switch (group) {
    case 'GK':
      return cf('roles.GK', 'Portiere');
    case 'DEF':
      return cf('roles.DEF', 'Difensore');
    case 'MID':
      return cf('roles.MID', 'Centrocampista');
    case 'FWD':
      return cf('roles.FWD', 'Attaccante');
    default:
      return null;
  }
}

function mirrorUnitLabel(metric: DuelMetric): string {
  return metric === 'FALLI_SUBITI'
    ? cf('panel.mirror.fouls', 'falli/90')
    : cf('panel.mirror.fouled', 'subiti/90');
}

function buildProbabilityPills(
  isCard: boolean,
  metric: DuelMetric,
  metricProps: PlayerMetricProps,
) {
  if (isCard) return [];
  const base = [
    { key: 'p1', value: metricProps.p1plus, label: `1+ ${metricLabel(metric).toLowerCase()}` },
    { key: 'p2', value: metricProps.p2plus, label: `2+` },
    { key: 'p3', value: metricProps.p3plus, label: `3+` },
  ];
  if (typeof metricProps.pCard === 'number') {
    base.push({ key: 'card', value: metricProps.pCard, label: cf('panel.pills.card', 'giallo') });
  }
  return base;
}

function buildSparkBars(
  values: number[],
  max: number,
  threshold: number,
  colors: { active: string; inactive: string },
) {
  return values.map((value, slot) => ({
    color: value >= threshold ? colors.active : colors.inactive,
    height: Math.max(SPARK_MIN_HEIGHT, Math.round(Math.min(1, value / max) * SPARK_MAX_HEIGHT)),
    key: `slot-${slot}`,
  }));
}

function buildPlayerSubtitle(
  isCard: boolean,
  metric: DuelMetric,
  metricProps: PlayerMetricProps,
  positionGroup: PositionGroup | null,
) {
  const parts: string[] = [];
  const role = roleLabel(positionGroup);
  if (role) parts.push(role);
  parts.push(cf('panel.minutes', "~{{min}}' attesi", { min: metricProps.expMinutes }));
  if (!isCard)
    parts.push(`${metricProps.per90.toFixed(1)} ${metricLabel(metric).toLowerCase()}/90`);
  return parts.join(' · ');
}

export const PlayerPropPanel = memo(function PlayerPropPanel({
  player,
  side,
  metric,
  metricProps,
  duels,
  positionGroup,
}: {
  player: PlayerView;
  side: 'home' | 'away';
  metric: DuelMetric;
  metricProps: PlayerMetricProps;
  duels: DuelEntry[];
  positionGroup: PositionGroup | null;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isCard = metric === 'CARTELLINO';

  const pills = useMemo(
    () => buildProbabilityPills(isCard, metric, metricProps),
    [isCard, metric, metricProps],
  );

  const sparkThreshold = isCard ? 1 : 2;
  const sparkValues = useMemo(() => [...metricProps.sparkline].reverse(), [metricProps.sparkline]);
  const sparkMax = Math.max(sparkThreshold, ...sparkValues, 1);
  const sparkBars = useMemo(
    () =>
      buildSparkBars(sparkValues, sparkMax, sparkThreshold, {
        active: theme.colors.accent,
        inactive: theme.colors.border,
      }),
    [sparkMax, sparkThreshold, sparkValues, theme.colors.accent, theme.colors.border],
  );
  const hit = isCard ? metricProps.hitCard : metricProps.hit2plus;

  const hitLabel = isCard
    ? cf('panel.hits.card', '{{hits}}/{{total}} con giallo', {
        hits: hit.hits,
        total: hit.total,
      })
    : cf('panel.hits.metric', '{{hits}}/{{total}} con 2+ {{category}}', {
        hits: hit.hits,
        total: hit.total,
        category: metricLabel(metric).toLowerCase(),
      });

  const headline = isCard
    ? `${Math.round((metricProps.pCard ?? 0) * 100)}%`
    : metricProps.lambdaMatch.toFixed(1);
  const headlineCaption = isCard
    ? cf('panel.lambda.card', 'prob. giallo')
    : cf('panel.lambda.metric', '{{category}} attesi', {
        category: metricLabel(metric).toLowerCase(),
      });

  const playerSubtitle = buildPlayerSubtitle(isCard, metric, metricProps, positionGroup);

  const jersey =
    player.number !== null && player.number !== undefined ? String(player.number) : '?';
  const dotColor = side === 'home' ? theme.colors.info : theme.colors.danger;

  return (
    <View style={styles.card} testID="combined-player-panel">
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { borderColor: dotColor }]}>
          {player.photo ? (
            <Image source={{ uri: player.photo }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <Text style={styles.avatarNumber}>{jersey}</Text>
          )}
        </View>
        <View style={styles.headerBody}>
          <Text style={styles.playerName} numberOfLines={1}>
            {formatPlayerName(player.name)}
          </Text>
          <Text style={styles.playerSub} numberOfLines={1}>
            {playerSubtitle}
          </Text>
        </View>
        <View style={styles.headline}>
          <Text style={[styles.headlineValue, { color: theme.colors.accent }]}>{headline}</Text>
          <Text style={styles.headlineCaption}>{headlineCaption}</Text>
        </View>
      </View>

      <View style={pills.length > 0 ? styles.pillsRow : null}>
        {pills.map((pill) => (
          <View key={pill.key} style={styles.probPill}>
            <Text
              style={[
                styles.probValue,
                {
                  color:
                    pill.value >= 0.55
                      ? theme.colors.accent
                      : pill.value >= 0.3
                        ? theme.colors.warning
                        : theme.colors.textMuted,
                },
              ]}
            >
              {Math.round(pill.value * 100)}%
            </Text>
            <Text style={styles.probLabel} numberOfLines={1}>
              {pill.label}
            </Text>
          </View>
        ))}
      </View>

      {sparkValues.length > 0 ? (
        <View style={styles.sparkRow}>
          <Text style={styles.sparkLabel}>{cf('panel.last10', 'Ultime 10:')}</Text>
          <View style={styles.sparkBars}>
            {sparkBars.map((bar) => (
              <View
                key={bar.key}
                style={[styles.sparkBar, { backgroundColor: bar.color, height: bar.height }]}
              />
            ))}
          </View>
          <Text style={styles.sparkHits}>{hitLabel}</Text>
        </View>
      ) : null}

      <View style={styles.duelsBlock}>
        <Text style={styles.duelsTitle}>{cf('panel.duels', 'I SUOI DUELLI')}</Text>
        {duels.length > 0 ? (
          duels.map(({ player: opp, pressure90 }) => (
            <View key={String(opp.id)} style={styles.duelRow}>
              <Text style={styles.duelName} numberOfLines={1}>
                {formatPlayerName(opp.name)}
              </Text>
              <Text
                style={[
                  styles.duelValue,
                  pressure90 >= 1.6 ? { color: theme.colors.warning } : null,
                ]}
              >
                {pressure90.toFixed(1)} {mirrorUnitLabel(metric)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.duelsEmpty}>
            {cf('nearby.empty', 'Nessun avversario vicino trovato')}
          </Text>
        )}
      </View>
    </View>
  );
});

PlayerPropPanel.displayName = 'PlayerPropPanel';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    avatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceElevated ?? theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      borderWidth: 2,
      height: 44,
      justifyContent: 'center',
      overflow: 'hidden',
      width: 44,
    },
    avatarImage: { height: 40, width: 40, borderRadius: 20 },
    avatarNumber: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      marginTop: theme.spacing.md,
      padding: theme.spacing.md,
    },
    duelName: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
    },
    duelRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 3,
    },
    duelValue: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    duelsBlock: {
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      marginTop: theme.spacing.md,
      paddingTop: theme.spacing.sm,
    },
    duelsEmpty: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    duelsTitle: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      letterSpacing: 0.6,
      marginBottom: theme.spacing.xs,
    },
    headerBody: { flex: 1 },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    headline: { alignItems: 'flex-end' },
    headlineCaption: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
    },
    headlineValue: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    pillsRow: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.md,
    },
    playerName: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    playerSub: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: 1,
    },
    probLabel: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginTop: 2,
    },
    probPill: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt ?? theme.colors.background,
      borderRadius: theme.radius.md,
      flex: 1,
      paddingVertical: theme.spacing.sm,
    },
    probValue: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
    sparkBar: {
      borderRadius: 2,
      width: 9,
    },
    sparkBars: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: 3,
      height: SPARK_MAX_HEIGHT,
    },
    sparkHits: {
      color: theme.colors.textPrimary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    sparkLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    sparkRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
  }) as const;
