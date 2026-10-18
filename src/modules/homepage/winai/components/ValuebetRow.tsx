/* eslint-disable react-native/no-unused-styles, react-native/no-raw-text */
import { useRouter } from 'expo-router';
import { ChevronRight, Flame } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';
import { isHttpUrl } from '@/src/shared/utils/url';

import { hw } from '../i18n/register';
import {
  formatWinAiNumericDate,
  formatWinAiOdds,
  formatWinAiTime,
  resolveWinAiFixtureLabel,
  resolveWinAiPickLabel,
} from '../services/display';
import { markWinAiValuebetsReturn } from '../services/navigationState';
import type { WinAiValuebetRow as WinAiValuebetRowType } from '../services/schemas';
import { withAlpha } from '../utils/color';
import {
  computeWinAiValueScore,
  resolveWinAiValueLevel,
  type WinAiValueLevelId,
} from '../utils/valueScore';

type AppThemeShape = ReturnType<typeof useAppTheme>;

type ValuebetRowProps = {
  row: WinAiValuebetRowType;
  isTopValue?: boolean;
};

// Scala "calore" delle fiamme: rosso (top) → arancione → giallo.
const FLAME_ORANGE = '#F97316';

function resolveFlameColor(id: WinAiValueLevelId, theme: AppThemeShape): string {
  if (id === 'high') return theme.colors.danger;
  if (id === 'medium') return FLAME_ORANGE;
  return theme.colors.warning;
}

function TeamRow({
  label,
  logo,
}: {
  label: string | null | undefined;
  logo: string | null | undefined;
}): React.ReactElement | null {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          height: 22,
          justifyContent: 'center',
          width: 22,
        },
        image: { borderRadius: theme.borderRadii.pill, height: 22, width: 22 },
        row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
        text: {
          color: theme.colors.textPrimary,
          flex: 1,
          fontFamily: theme.fonts.bold,
          minWidth: 0,
        },
      }),
    [theme],
  );

  if (!label) return null;
  const initials = label
    .split(' ')
    .map((part) => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join('');

  return (
    <View style={styles.row}>
      {logo ? (
        <Image source={{ uri: logo }} style={styles.image} contentFit="contain" />
      ) : (
        <View style={styles.badge}>
          <AppText variant="caption" style={{ color: theme.colors.textSecondary }}>
            {initials || '?'}
          </AppText>
        </View>
      )}
      <AppText numberOfLines={1} variant="label" style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

export function ValuebetRow({ row, isTopValue = false }: ValuebetRowProps): React.ReactElement {
  const router = useRouter();
  const theme = useAppTheme();
  const flagSource = isHttpUrl(row.leagueCountryFlag ?? undefined) ? row.leagueCountryFlag : null;
  const [failedFlagSource, setFailedFlagSource] = useState<string | null>(null);
  const flagVisible = Boolean(flagSource && flagSource !== failedFlagSource);

  const level = resolveWinAiValueLevel(computeWinAiValueScore(row));
  const flameColor = resolveFlameColor(level.id, theme);
  const pick = resolveWinAiPickLabel(row);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        cardTop: { borderColor: withAlpha(theme.colors.accent, 0.5) },
        dateText: { color: theme.colors.textMuted },
        flag: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: StyleSheet.hairlineWidth,
          height: 20,
          width: 20,
        },
        flames: { flexDirection: 'row', gap: 3 },
        leagueRow: {
          alignItems: 'center',
          flex: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          minWidth: 0,
        },
        leagueText: { color: theme.colors.textMuted, flex: 1, minWidth: 0 },
        metaRight: { alignItems: 'center', flexDirection: 'row', gap: 2 },
        metaRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
        midRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
        },
        oddCol: { alignItems: 'flex-end', minWidth: 60 },
        oddValue: {
          color: theme.colors.accent,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes['2xl'],
          lineHeight: theme.fontSizes['2xl'] + 2,
        },
        pickContext: { color: theme.colors.textMuted, marginTop: 1 },
        pickHeadline: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.md,
        },
        pickLeft: { flex: 1, minWidth: 0 },
        pickRow: {
          alignItems: 'center',
          borderTopColor: theme.colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingTop: theme.spacing.sm,
        },
        teamsCol: { flex: 1, gap: 3, minWidth: 0 },
        topBadge: {
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: withAlpha(theme.colors.accent, 0.16),
          borderRadius: theme.borderRadii.pill,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 2,
        },
        topBadgeText: {
          color: theme.colors.accent,
          fontFamily: theme.fonts.bold,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        },
        valueCol: { alignItems: 'flex-end' },
        valueTitle: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.4,
          marginBottom: 3,
          textTransform: 'uppercase',
        },
      }),
    [theme],
  );

  const leagueLabel = row.leagueName ?? `League #${row.leagueId ?? '-'}`;
  const dateLabel = formatWinAiNumericDate(row.kickoffAt ?? row.createdAt);
  const timeLabel = formatWinAiTime(row.kickoffAt ?? row.createdAt);
  const hasTeamTitle = Boolean(row.homeTeam || row.awayTeam);

  const openMatch = () => {
    markWinAiValuebetsReturn();
    router.push(matchEntryHref(row.fixtureId, { returnTo: 'winai-valuebets' }));
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={openMatch}
      style={[styles.card, isTopValue && styles.cardTop]}
    >
      {isTopValue ? (
        <View style={styles.topBadge}>
          <Flame size={12} color={theme.colors.accent} fill={theme.colors.accent} />
          <AppText variant="caption" style={styles.topBadgeText}>
            {hw('value.top', 'Migliore')}
          </AppText>
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.leagueRow}>
          {flagVisible && flagSource ? (
            <Image
              source={{ uri: flagSource }}
              style={styles.flag}
              contentFit="cover"
              onError={() => setFailedFlagSource(flagSource)}
              testID="winai-valuebet-country-flag"
            />
          ) : null}
          <AppText numberOfLines={1} variant="caption" style={styles.leagueText}>
            {leagueLabel}
          </AppText>
        </View>
        <View style={styles.metaRight}>
          <AppText variant="caption" style={styles.dateText}>
            {`${dateLabel} · ${timeLabel}`}
          </AppText>
          <ChevronRight size={15} color={theme.colors.textMuted} />
        </View>
      </View>

      <View style={styles.midRow}>
        <View style={styles.teamsCol}>
          {hasTeamTitle ? (
            <>
              <TeamRow label={row.homeTeam} logo={row.homeTeamLogo} />
              <TeamRow label={row.awayTeam} logo={row.awayTeamLogo} />
            </>
          ) : (
            <AppText numberOfLines={2} variant="label">
              {resolveWinAiFixtureLabel(row)}
            </AppText>
          )}
        </View>
        <View style={styles.oddCol}>
          <AppText style={styles.oddValue}>{formatWinAiOdds(row.odd)}</AppText>
        </View>
      </View>

      <View style={styles.pickRow}>
        <View style={styles.pickLeft}>
          <AppText numberOfLines={1} style={styles.pickHeadline}>
            {pick.headline}
          </AppText>
          <AppText numberOfLines={1} variant="caption" style={styles.pickContext}>
            {pick.context}
          </AppText>
        </View>
        <View style={styles.valueCol}>
          <AppText style={styles.valueTitle}>{hw('value.title', 'Valore')}</AppText>
          <View style={styles.flames}>
            {Array.from({ length: level.flames }).map((_, index) => (
              <Flame key={`flame-${index}`} size={16} color={flameColor} fill={flameColor} />
            ))}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
