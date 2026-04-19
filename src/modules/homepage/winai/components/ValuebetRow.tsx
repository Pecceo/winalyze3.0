/* eslint-disable react-native/no-inline-styles, react-native/no-raw-text, react-native/no-unused-styles */
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Clock3, Store } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { fetchWinAiBookmakerQuotes, type WinAiBookmakerQuote } from '../services/bookmakers';
import {
  formatWinAiCompact,
  formatWinAiOdds,
  formatWinAiShortDate,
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

function TeamBadge({ label, logo, size = 30 }: TeamBadgeProps): React.ReactElement {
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
  onPress,
}: {
  label: string | null | undefined;
  logo: string | null | undefined;
  onPress: () => void;
}): React.ReactElement | null {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          paddingVertical: 2,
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
    <Pressable
      accessibilityLabel={`${hw('valuebet.openMatch', 'Apri partita')}: ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.row}
    >
      <TeamBadge label={label} logo={logo} />
      <AppText numberOfLines={1} variant="label" style={styles.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function ValuebetRow({ row }: ValuebetRowProps): React.ReactElement {
  const router = useRouter();
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const [quotes, setQuotes] = useState<WinAiBookmakerQuote[]>([]);
  const [quotesStatus, setQuotesStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  useEffect(() => {
    let mounted = true;

    async function run() {
      if (!expanded || quotesStatus !== 'idle') return;

      setQuotesStatus('loading');
      try {
        const nextQuotes = await fetchWinAiBookmakerQuotes(row);
        if (!mounted) return;
        setQuotes(nextQuotes);
        setQuotesStatus('ready');
      } catch {
        if (!mounted) return;
        setQuotes([]);
        setQuotesStatus('error');
      }
    }

    void run();

    return () => {
      mounted = false;
    };
  }, [expanded, quotesStatus, row]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        bookButton: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
          minWidth: 92,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        bookPanel: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
        },
        bookRow: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderRadius: theme.borderRadii.md,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.md,
          overflow: 'hidden',
          padding: theme.spacing.md,
        },
        content: {
          flex: 1,
          gap: theme.spacing.md,
          minWidth: 0,
        },
        fixtureFallback: {
          marginTop: theme.spacing.xs,
        },
        flag: {
          borderColor: theme.colors.border,
          borderRadius: 3,
          borderWidth: 1,
          height: 13,
          width: 19,
        },
        flagPlaceholder: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: 3,
          borderWidth: 1,
          height: 13,
          width: 19,
        },
        line: {
          backgroundColor: theme.colors.divider,
          height: 1,
          marginLeft: 15,
          width: 26,
        },
        metaItem: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
        },
        metaRow: {
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        oddPanel: {
          alignItems: 'flex-end',
          gap: theme.spacing.sm,
          minWidth: 94,
        },
        oddValue: {
          backgroundColor: theme.colors.accentSoft,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          minWidth: 86,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        playableTag: {
          backgroundColor: theme.colors.accentSoft,
          borderRadius: theme.borderRadii.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 3,
        },
        retryButton: {
          alignSelf: 'flex-start',
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.xs,
        },
        rowTop: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
        },
        titleStack: {
          gap: theme.spacing.xs,
        },
      }),
    [theme],
  );

  const fixtureLabel = resolveWinAiFixtureLabel(row);
  const marketLabel = resolveWinAiMarketLabel(row);
  const selectionLabel = resolveWinAiSelectionBaseLabel(row.selectionKey);
  const leagueLabel = row.leagueName ?? `League #${row.leagueId ?? '-'}`;
  const dateLabel = formatWinAiShortDate(row.kickoffAt ?? row.createdAt);
  const timeLabel = formatWinAiTime(row.kickoffAt ?? row.createdAt);
  const BookIcon = expanded ? ChevronUp : ChevronDown;
  const hasTeamTitle = Boolean(row.homeTeam || row.awayTeam);
  const openMatch = () => {
    router.push(`/match/${row.fixtureId}`);
  };
  const bookButtonLabel =
    quotesStatus === 'loading'
      ? hw('bookmakers.loadingShort', 'Cerco')
      : expanded
        ? hw('bookmakers.close', 'Chiudi')
        : quotesStatus === 'ready' && quotes.length > 0
          ? hw('bookmakers.count', '{{count}} book', { count: quotes.length })
          : hw('bookmakers.open', 'Book');

  return (
    <View style={styles.card}>
      <View style={styles.rowTop}>
        <View style={styles.content}>
          <View style={styles.metaRow}>
            {row.leagueCountryFlag ? (
              <Image
                source={{ uri: row.leagueCountryFlag }}
                style={styles.flag}
                contentFit="cover"
              />
            ) : (
              <View style={styles.flagPlaceholder} />
            )}
            <AppText variant="caption">{leagueLabel}</AppText>
            <View style={styles.metaItem}>
              <Clock3 size={13} color={theme.colors.textMuted} />
              <AppText variant="caption">{`${dateLabel} · ${timeLabel}`}</AppText>
            </View>
          </View>

          <View style={styles.titleStack}>
            <TeamTitleRow label={row.homeTeam} logo={row.homeTeamLogo} onPress={openMatch} />
            {row.homeTeam && row.awayTeam ? <View style={styles.line} /> : null}
            <TeamTitleRow label={row.awayTeam} logo={row.awayTeamLogo} onPress={openMatch} />
            {!hasTeamTitle ? (
              <Pressable
                accessibilityRole="button"
                onPress={openMatch}
                style={styles.fixtureFallback}
              >
                <AppText numberOfLines={2} variant="label">
                  {fixtureLabel}
                </AppText>
              </Pressable>
            ) : null}
          </View>

          <WinAiBetTerms market={marketLabel} selection={selectionLabel} total={row.total} />
        </View>

        <View style={styles.oddPanel}>
          <View style={styles.oddValue}>
            <AppText variant="caption">{hw('bookmakers.odd', 'Quota')}</AppText>
            <AppText variant="label" style={{ color: theme.colors.accent }}>
              {formatWinAiOdds(row.odd)}
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setExpanded((current) => !current)}
            style={styles.bookButton}
          >
            {quotesStatus === 'loading' ? (
              <ActivityIndicator size="small" color={theme.colors.textSecondary} />
            ) : (
              <Store size={15} color={theme.colors.textSecondary} />
            )}
            <AppText variant="caption">{bookButtonLabel}</AppText>
            {quotesStatus !== 'loading' ? (
              <BookIcon size={15} color={theme.colors.textSecondary} />
            ) : null}
          </Pressable>
        </View>
      </View>

      {expanded ? (
        <View style={styles.bookPanel}>
          {quotesStatus === 'loading' ? (
            <AppText variant="caption">{hw('bookmakers.loading', 'Caricamento quote...')}</AppText>
          ) : quotesStatus === 'error' ? (
            <>
              <AppText variant="caption">
                {hw('bookmakers.error', 'Le quote bookmaker non sono disponibili.')}
              </AppText>
              <Pressable
                accessibilityRole="button"
                onPress={() => setQuotesStatus('idle')}
                style={styles.retryButton}
              >
                <AppText variant="label">{hw('bookmakers.retry', 'Riprova')}</AppText>
              </Pressable>
            </>
          ) : quotes.length === 0 ? (
            <AppText variant="caption">
              {hw('bookmakers.empty', 'Nessun bookmaker disponibile per questa quota.')}
            </AppText>
          ) : (
            quotes.map((quote) => {
              const isPlayable =
                row.odd !== null && row.odd !== undefined ? quote.value >= row.odd - 0.001 : false;

              return (
                <View key={quote.id} style={styles.bookRow}>
                  <View>
                    <AppText variant="label">{quote.bookmakerName}</AppText>
                    {quote.line !== null && quote.line !== undefined ? (
                      <AppText variant="caption">
                        {`${hw('bookmakers.line', 'Linea')} ${formatWinAiCompact(quote.line, 1)}`}
                      </AppText>
                    ) : null}
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: theme.spacing.xs }}>
                    <AppText variant="label">{formatWinAiOdds(quote.value)}</AppText>
                    {isPlayable ? (
                      <View style={styles.playableTag}>
                        <AppText variant="caption">
                          {hw('bookmakers.playable', 'Giocabile')}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      ) : null}
    </View>
  );
}
