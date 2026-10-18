// File: src/modules/match/upcoming/combined-formations/components/RefereeCard.tsx
// Descrizione: Card compatta dell'arbitro designato: medie gialli/falli e tag severità.
// Responsabilità: Presentazionale puro; nulla se l'arbitro non è designato.
// Utilizzo: Sopra il campo nella CombinedFormationsScreen.

import { Scale } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import type { RefereeSeverity, RefereeView } from '../hooks/useCombinedFormations';
import { cf } from '../i18n/register';

function severityLabel(severity: RefereeSeverity): string {
  switch (severity) {
    case 'strict':
      return cf('referee.severity.strict', 'Severo');
    case 'lenient':
      return cf('referee.severity.lenient', 'Permissivo');
    case 'balanced':
    default:
      return cf('referee.severity.balanced', 'Nella media');
  }
}

function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#')) return hex;
  const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const RefereeCard = memo(function RefereeCard({ referee }: { referee: RefereeView | null }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (!referee || !referee.name) return null;

  const severityColor =
    referee.severity === 'strict'
      ? theme.colors.danger
      : referee.severity === 'lenient'
        ? theme.colors.accent
        : theme.colors.textSecondary;

  return (
    <View style={styles.card} testID="combined-referee-card">
      <View style={styles.iconWrap}>
        {referee.imagePath ? (
          <Image source={{ uri: referee.imagePath }} style={styles.image} contentFit="cover" />
        ) : (
          <Scale size={18} color={theme.colors.warning} />
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {referee.name}
        </Text>
        <View style={styles.statsRow}>
          {typeof referee.yellowsPerMatch === 'number' ? (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{referee.yellowsPerMatch.toFixed(1)}</Text>
              <Text style={styles.statLabel}>
                {cf('referee.yellowsPerMatch', 'gialli/partita')}
              </Text>
            </View>
          ) : null}
          {typeof referee.foulsPerMatch === 'number' ? (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{referee.foulsPerMatch.toFixed(1)}</Text>
              <Text style={styles.statLabel}>{cf('referee.foulsPerMatch', 'falli/partita')}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View
        style={[
          styles.tag,
          {
            backgroundColor: withAlpha(severityColor, 0.14),
            borderColor: withAlpha(severityColor, 0.4),
          },
        ]}
      >
        <Text style={[styles.tagText, { color: severityColor }]}>
          {severityLabel(referee.severity)}
        </Text>
      </View>
    </View>
  );
});

RefereeCard.displayName = 'RefereeCard';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    body: { flex: 1 },
    card: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    iconWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceElevated ?? theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      height: 34,
      justifyContent: 'center',
      overflow: 'hidden',
      width: 34,
    },
    image: { height: 34, width: 34 },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    statItem: {
      alignItems: 'baseline',
      flexDirection: 'row',
      gap: 4,
    },
    statLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    statsRow: {
      columnGap: theme.spacing.md,
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 2,
      rowGap: 2,
    },
    statValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    tag: {
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    tagText: {
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      letterSpacing: 0.3,
    },
  }) as const;
