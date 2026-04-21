/* eslint-disable react-native/no-unused-styles */
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ArrowUpRight, Clock3 } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { isHttpUrl } from '@/src/shared/utils/url';

import { hw } from '../i18n/register';
import {
  formatWinAiNumericDate,
  formatWinAiOdds,
  formatWinAiTime,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiSelectionBaseLabel,
} from '../services/display';
import type { WinAiValuebetRow as WinAiValuebetRowType } from '../services/schemas';

import { WinAiBetTerms } from './WinAiBetTerms';

type ValuebetRowProps = {
  row: WinAiValuebetRowType;
};

type TeamBadgeProps = {
  label: string | null | undefined;
  logo: string | null | undefined;
  size?: number;
};

function TeamBadge({ label, logo, size = 22 }: TeamBadgeProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        fallback: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          height: size,
          justifyContent: 'center',
          width: size,
        },
        image: {
          borderRadius: theme.borderRadii.pill,
          height: size,
          width: size,
        },
      }),
    [size, theme],
  );

  const initials = (label ?? '?')
    .split(' ')
    .map((part) => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join('');

  if (logo) {
    return <Image source={{ uri: logo }} style={styles.image} contentFit="contain" />;
  }

  return (
    <View style={styles.fallback}>
      <AppText variant="caption" style={{ color: theme.colors.textPrimary }}>
        {initials || '?'}
      </AppText>
    </View>
  );
}

function TeamTitleRow({
  label,
  logo,
  size = 22,
}: {
  label: string | null | undefined;
  logo: string | null | undefined;
  size?: number;
}): React.ReactElement | null {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
        },
        text: {
          flex: 1,
          minWidth: 0,
        },
      }),
    [theme],
  );

  if (!label) return null;

  return (
    <View style={styles.row}>
      <TeamBadge label={label} logo={logo} size={size} />
      <AppText numberOfLines={1} variant="label" style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

export function ValuebetRow({ row }: ValuebetRowProps): React.ReactElement {
  const router = useRouter();
  const theme = useAppTheme();
  const flagSource = isHttpUrl(row.leagueCountryFlag ?? undefined) ? row.leagueCountryFlag : null;
  const [flagVisible, setFlagVisible] = useState(Boolean(flagSource));

  useEffect(() => {
    setFlagVisible(Boolean(flagSource));
  }, [flagSource]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.xs,
          overflow: 'hidden',
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
        },
        content: {
          gap: theme.spacing.xs,
          minWidth: 0,
        },
        dateBox: {
          alignItems: 'flex-end',
          gap: 1,
          minWidth: 58,
        },
        fixtureFallback: {
          marginTop: theme.spacing.xs,
        },
        flag: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: StyleSheet.hairlineWidth,
          height: 24,
          width: 24,
        },
        footer: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: 2,
        },
        leagueCopy: {
          flex: 1,
          minWidth: 0,
        },
        leagueRow: {
          alignItems: 'center',
          flex: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          minWidth: 0,
        },
        matchButton: {
          alignItems: 'center',
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 6,
        },
        metaItem: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
        },
        metaRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
        },
        quote: {
          color: theme.colors.accent,
          fontSize: 20,
          lineHeight: 24,
        },
        termsWrap: {
          minWidth: 0,
        },
        titleStack: {
          gap: 3,
        },
      }),
    [theme],
  );

  const fixtureLabel = resolveWinAiFixtureLabel(row);
  const marketLabel = resolveWinAiMarketLabel(row);
  const selectionLabel = resolveWinAiSelectionBaseLabel(row.selectionKey);
  const leagueLabel = row.leagueName ?? `League #${row.leagueId ?? '-'}`;
  const dateLabel = formatWinAiNumericDate(row.kickoffAt ?? row.createdAt);
  const timeLabel = formatWinAiTime(row.kickoffAt ?? row.createdAt);
  const hasTeamTitle = Boolean(row.homeTeam || row.awayTeam);

  const openMatch = () => {
    router.push(`/match/${row.fixtureId}`);
  };

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <View style={styles.leagueRow}>
          {flagVisible && flagSource ? (
            <Image
              source={{ uri: flagSource }}
              style={styles.flag}
              contentFit="cover"
              onError={() => setFlagVisible(false)}
            />
          ) : null}
          <AppText numberOfLines={1} variant="caption" style={styles.leagueCopy}>
            {leagueLabel}
          </AppText>
        </View>

        <View style={styles.dateBox}>
          <AppText variant="label">{dateLabel}</AppText>
          <View style={styles.metaItem}>
            <Clock3 size={12} color={theme.colors.textMuted} />
            <AppText variant="caption">{timeLabel}</AppText>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.titleStack}>
          <TeamTitleRow label={row.homeTeam} logo={row.homeTeamLogo} />
          <TeamTitleRow label={row.awayTeam} logo={row.awayTeamLogo} />
          {!hasTeamTitle ? (
            <View style={styles.fixtureFallback}>
              <AppText numberOfLines={2} variant="label">
                {fixtureLabel}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.termsWrap}>
          <WinAiBetTerms market={marketLabel} selection={selectionLabel} total={row.total} />
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable accessibilityRole="button" onPress={openMatch} style={styles.matchButton}>
          <AppText variant="caption">{hw('valuebet.openMatchCta', 'Vai alla partita')}</AppText>
          <ArrowUpRight size={14} color={theme.colors.textSecondary} />
        </Pressable>

        <AppText variant="label" style={styles.quote}>
          {formatWinAiOdds(row.odd)}
        </AppText>
      </View>
    </View>
  );
}
