// File: src/modules/match/upcoming/combined-formations/components/TopAngles.tsx
// Descrizione: Classifica dei migliori spunti del match (candidati giallo, over falli, duelli caldi).
// Responsabilità: Presentazionale; il tap seleziona il giocatore sul campo.
// Utilizzo: In fondo alla CombinedFormationsScreen, sempre visibile.

import { Flame, Swords, Target } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { cf } from '../i18n/register';
import type { Angle, AngleReason } from '../utils/propsModel';

function reasonText(reason: AngleReason): string {
  switch (reason.kind) {
    case 'per90':
      return cf('angles.reason.per90', '{{value}} falli/90', {
        value: reason.value.toFixed(1),
      });
    case 'hitrate':
      return cf('angles.reason.hitrate', '{{hits}}/{{total}} ultime con {{threshold}}+', {
        hits: reason.hits,
        total: reason.total,
        threshold: reason.threshold,
      });
    case 'referee':
      return cf('angles.reason.referee', 'arbitro severo ({{value}} gialli/partita)', {
        value: reason.yellowsPerMatch.toFixed(1),
      });
    case 'duel':
    default:
      return cf('angles.reason.duel', 'duella con {{name}} ({{value}} subiti/90)', {
        name: formatPlayerName(reason.opponentName),
        value: reason.pressure90.toFixed(1),
      });
  }
}

function angleTitle(angle: Angle): string {
  switch (angle.kind) {
    case 'card':
      return cf('angles.card', '{{name}} — candidato al giallo', {
        name: formatPlayerName(angle.playerName),
      });
    case 'fouls_over':
      return cf('angles.fouls', '{{name}} — over 1.5 falli', {
        name: formatPlayerName(angle.playerName),
      });
    case 'hot_zone':
    default:
      return cf('angles.zone', 'Duello caldo — {{name}} vs {{opponent}}', {
        name: formatPlayerName(angle.playerName),
        opponent: formatPlayerName(angle.opponentName ?? ''),
      });
  }
}

export const TopAngles = memo(function TopAngles({
  angles,
  statsReady,
  onAnglePress,
}: {
  angles: Angle[];
  statsReady: boolean;
  onAnglePress?: (playerId: string) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const probColor = (p: number) =>
    p >= 0.55 ? theme.colors.accent : p >= 0.3 ? theme.colors.warning : theme.colors.textSecondary;

  const renderBadge = (angle: Angle) => {
    if (angle.kind === 'card') {
      return <View style={styles.cardBadge} />;
    }
    if (angle.kind === 'fouls_over') {
      return <Flame size={20} color={theme.colors.danger} />;
    }
    return <Swords size={20} color={theme.colors.warning} />;
  };

  return (
    <View style={styles.block} testID="combined-top-angles">
      <View style={styles.titleRow}>
        <Target size={16} color={theme.colors.accent} />
        <Text style={styles.title}>{cf('angles.title', 'I migliori spunti del match')}</Text>
      </View>

      {angles.length === 0 ? (
        <Text style={styles.empty}>
          {statsReady
            ? cf('angles.empty', 'Nessuno spunto rilevante per questo match')
            : cf('angles.loading', 'Calcolo degli spunti in corso…')}
        </Text>
      ) : (
        angles.map((angle) => (
          <Pressable
            key={angle.id}
            accessibilityRole="button"
            accessibilityLabel={angleTitle(angle)}
            onPress={() => onAnglePress?.(angle.playerId)}
            style={styles.row}
            testID={`combined-angle-${angle.id}`}
          >
            <View style={styles.badgeWrap}>{renderBadge(angle)}</View>
            <View style={styles.body}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {angleTitle(angle)}
              </Text>
              {angle.reasons.length > 0 ? (
                <Text style={styles.rowSub} numberOfLines={1}>
                  {angle.reasons.map(reasonText).join(' · ')}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.probability, { color: probColor(angle.probability) }]}>
              {Math.round(angle.probability * 100)}%
            </Text>
          </Pressable>
        ))
      )}
    </View>
  );
});

TopAngles.displayName = 'TopAngles';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    badgeWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 26,
    },
    block: { marginTop: theme.spacing.lg },
    body: { flex: 1 },
    cardBadge: {
      backgroundColor: theme.colors.warning,
      borderRadius: 3,
      height: 17,
      width: 12,
    },
    empty: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    probability: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginLeft: theme.spacing.sm,
    },
    row: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    rowSub: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(9, theme.fontSizes.xs - 1),
      marginTop: 1,
    },
    rowTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
    titleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginBottom: theme.spacing.sm,
    },
  }) as const;
