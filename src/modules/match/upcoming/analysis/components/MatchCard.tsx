// File: src/modules/match/upcoming/analysis/components/MatchCard.tsx
// Descrizione: Riga grafica per singola partita con barra colorata e popup valore.
// Responsabilità: Presentare logo avversaria, barra con colore/linea e valore su tap.
// Utilizzo: Usata nella lista partite delle colonne Home/Away della PreMatch Analysis.

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import {
  AWAY_ICON_BLACK,
  AWAY_ICON_WHITE,
  HOME_ICON_BLACK,
  HOME_ICON_WHITE,
} from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import { ta } from '../i18n/register';
import type { MatchData } from '../services/schemas';
import type { StatTone } from '../utils/compute';

type Props = {
  match: MatchData;
  teamId: string | number;
  getValue: (m: MatchData, teamId: string | number) => number | string | null;
  getNumericValue: (m: MatchData, teamId: string | number) => number | null;
  getTone: (m: MatchData, teamId: string | number) => StatTone;
  maxValue: number;
  showLocationIcon?: boolean;
  compactBar?: boolean;
};

function MatchCardBase({
  match,
  teamId,
  getValue,
  getNumericValue,
  getTone,
  maxValue,
  showLocationIcon = false,
  compactBar = false,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const iconSize = Math.max(14, Math.round(theme.spacing.sm));
  const minFillWidth = Math.max(26, Math.round(theme.spacing.xl));
  const compactWidth = iconSize + theme.spacing.sm * 2;
  const isHomeTeam = String(match.home_team_id) === String(teamId);
  const opponent = isHomeTeam ? match.away_team : match.home_team;
  const statValue = getValue(match, teamId);
  const numericValue = getNumericValue(match, teamId);
  const tone = getTone(match, teamId);
  const barColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'danger'
        ? theme.colors.danger
        : tone === 'warning'
          ? theme.colors.warning
          : theme.colors.surfaceAlt;
  const useDarkIcon = tone === 'success' || tone === 'warning';
  const iconSource = isHomeTeam
    ? showLocationIcon
      ? HOME_ICON_WHITE
      : useDarkIcon
        ? HOME_ICON_BLACK
        : HOME_ICON_WHITE
    : showLocationIcon
      ? AWAY_ICON_WHITE
      : useDarkIcon
        ? AWAY_ICON_BLACK
        : AWAY_ICON_WHITE;

  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  const ratio =
    typeof numericValue === 'number' && Number.isFinite(numericValue)
      ? Math.min(Math.max(numericValue / safeMax, 0), 1)
      : 0.45;
  const [barWidth, setBarWidth] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastWidth, setToastWidth] = useState(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const handlePress = () => {
    setShowToast(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowToast(false), 1600);
  };

  const fillWidth =
    barWidth > 0
      ? compactBar
        ? compactWidth
        : Math.max(minFillWidth, Math.round(barWidth * ratio))
      : undefined;
  const displayValue = statValue !== null ? String(statValue) : ta('labels.na', 'N/A');
  const resultLetter =
    tone === 'success'
      ? ta('result.win', 'V')
      : tone === 'danger'
        ? ta('result.loss', 'S')
        : tone === 'warning'
          ? ta('result.draw', 'P')
          : '–';
  const resultBadgeColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'danger'
        ? theme.colors.danger
        : tone === 'warning'
          ? theme.colors.warning
          : theme.colors.surfaceAlt;
  const resultBadgeTextColor =
    tone === 'warning' ? theme.colors.black : theme.colors.accentContrast;
  const toastAnchor = barWidth > 0 ? Math.min(fillWidth ?? 0, barWidth) : 0;
  const toastVisible = showToast && barWidth > 0;
  const toastStyle = useMemo(
    () => ({
      left: toastAnchor,
      transform: [{ translateX: -toastWidth }],
      opacity: toastWidth ? 1 : 0,
    }),
    [toastAnchor, toastWidth],
  );

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${ta('labels.vs', 'VS')} ${opponent?.name ?? ''}: ${displayValue}`}
      testID={`match-card-${match.id}`}
      style={styles.row}
    >
      <View style={styles.logoWrap}>
        {opponent?.logo ? (
          <Image
            source={{ uri: opponent.logo }}
            style={styles.logo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={styles.logoFallback}>
            <Text style={styles.logoFallbackText}>
              {(opponent?.name ?? '?').slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
      </View>
      {compactBar ? (
        <View style={styles.resultWrap}>
          <Text style={styles.resultScore}>{displayValue}</Text>
          <View style={[styles.resultBadge, { backgroundColor: resultBadgeColor }]}>
            <Text style={[styles.resultBadgeText, { color: resultBadgeTextColor }]}>
              {resultLetter}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.barWrap}>
          <View
            style={styles.barTrack}
            onLayout={(event) => setBarWidth(Math.round(event.nativeEvent.layout.width))}
          >
            <View style={[styles.barFill, { backgroundColor: barColor, width: fillWidth }]}>
              {showLocationIcon ? (
                <Image source={iconSource} style={styles.barIcon} contentFit="contain" />
              ) : null}
            </View>
          </View>
          {toastVisible ? (
            <View
              style={[styles.toast, toastStyle]}
              onLayout={(e) => setToastWidth(e.nativeEvent.layout.width)}
            >
              <Text style={styles.toastText}>{displayValue}</Text>
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

// Memoizzazione leggera: evita re-render se match/teamId non cambiano
export const MatchCard = memo(
  MatchCardBase,
  (prev, next) =>
    prev.teamId === next.teamId &&
    prev.match.id === next.match.id &&
    prev.match.date === next.match.date &&
    prev.match.home_team_id === next.match.home_team_id &&
    prev.match.away_team_id === next.match.away_team_id &&
    prev.getValue === next.getValue &&
    prev.getTone === next.getTone &&
    prev.getNumericValue === next.getNumericValue &&
    prev.maxValue === next.maxValue &&
    prev.showLocationIcon === next.showLocationIcon &&
    prev.compactBar === next.compactBar,
);

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const barHeight = Math.max(24, Math.round(theme.spacing.lg));
  const logoSize = Math.max(26, Math.round(theme.spacing.xl));
  const iconSize = Math.max(14, Math.round(theme.spacing.sm));
  return {
    barFill: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: '100%',
      justifyContent: 'flex-start',
      paddingLeft: theme.spacing.sm,
    },
    barIcon: { height: iconSize, width: iconSize },
    barTrack: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      height: barHeight,
      overflow: 'hidden',
      width: '100%',
    },
    barWrap: { flex: 1, justifyContent: 'center', position: 'relative' },
    logo: { height: logoSize, width: logoSize },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.pill,
      height: logoSize,
      justifyContent: 'center',
      width: logoSize,
    },
    logoFallbackText: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    logoWrap: {
      alignItems: 'center',
      height: logoSize,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: logoSize,
    },
    resultBadge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      justifyContent: 'center',
      minWidth: 26,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    resultBadgeText: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    resultScore: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    resultWrap: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      marginBottom: theme.spacing.sm,
    },
    toast: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.pill,
      elevation: 3,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: Math.max(4, Math.round(theme.spacing.xs)),
      position: 'absolute',
      shadowColor: theme.colors.black,
      shadowOffset: { height: 2, width: 0 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      top: -Math.round(theme.spacing.lg),
    },
    toastText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
  } as const;
};
