/* eslint-disable react-native/no-inline-styles, react-native/no-raw-text, react-native/no-unused-styles */
import { Image } from 'expo-image';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import { fetchWinAiBookmakerQuotes, type WinAiBookmakerQuote } from '../services/bookmakers';
import {
  formatWinAiCompact,
  formatWinAiOdds,
  formatWinAiShortDate,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiSelectionLabel,
} from '../services/display';
import type { WinAiValuebetRow as WinAiValuebetRowType } from '../services/schemas';

type ValuebetRowProps = {
  row: WinAiValuebetRowType;
};

function TeamBadge({
  label,
  logo,
}: {
  label: string | null | undefined;
  logo: string | null | undefined;
}): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        fallback: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          height: 26,
          justifyContent: 'center',
          width: 26,
        },
        image: {
          borderRadius: theme.borderRadii.pill,
          height: 26,
          width: 26,
        },
      }),
    [theme],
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

export function ValuebetRow({ row }: ValuebetRowProps): React.ReactElement {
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
        booksButton: {
          alignItems: 'center',
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
          minWidth: 86,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        booksPanel: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
        },
        booksRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        booksTag: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        header: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
        },
        meta: {
          gap: theme.spacing.xs,
        },
        metaLine: {
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        quoteColumn: {
          alignItems: 'flex-end',
          gap: theme.spacing.sm,
          minWidth: 86,
        },
        subtitlePill: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        teamLine: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
        },
      }),
    [theme],
  );

  const fixtureLabel = resolveWinAiFixtureLabel(row);
  const marketLabel = resolveWinAiMarketLabel(row);
  const selectionLabel = resolveWinAiSelectionLabel(row);
  const leagueLabel = row.leagueName ?? `League #${row.leagueId ?? '-'}`;
  const dateLabel = formatWinAiShortDate(row.kickoffAt ?? row.createdAt);
  const BookIcon = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.meta, { flex: 1, minWidth: 0 }]}>
          <View style={styles.teamLine}>
            <TeamBadge label={row.homeTeam} logo={row.homeTeamLogo} />
            <TeamBadge label={row.awayTeam} logo={row.awayTeamLogo} />
            <AppText variant="caption">{`${leagueLabel} • ${dateLabel}`}</AppText>
          </View>

          <AppText numberOfLines={2} variant="label">
            {fixtureLabel}
          </AppText>

          <View style={styles.metaLine}>
            <AppText numberOfLines={1} variant="caption">
              {marketLabel}
            </AppText>
            <View style={styles.subtitlePill}>
              <AppText variant="caption">{selectionLabel}</AppText>
            </View>
          </View>
        </View>

        <View style={styles.quoteColumn}>
          <AppText variant="sectionTitle">{formatWinAiOdds(row.odd)}</AppText>

          <Pressable
            accessibilityRole="button"
            onPress={() => setExpanded((current) => !current)}
            style={styles.booksButton}
          >
            <AppText variant="caption">
              {expanded
                ? hw('bookmakers.close', 'Chiudi')
                : quotesStatus === 'ready' && quotes.length > 0
                  ? hw('bookmakers.count', '{{count}} book', { count: quotes.length })
                  : hw('bookmakers.open', 'Book')}
            </AppText>
            <BookIcon size={16} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      {expanded ? (
        <View style={styles.booksPanel}>
          {quotesStatus === 'loading' ? (
            <AppText variant="caption">{hw('bookmakers.loading', 'Caricamento quote...')}</AppText>
          ) : quotesStatus === 'error' ? (
            <AppText variant="caption">
              {hw('bookmakers.error', 'Le quote bookmaker non sono disponibili.')}
            </AppText>
          ) : quotes.length === 0 ? (
            <AppText variant="caption">
              {hw('bookmakers.empty', 'Nessun bookmaker disponibile per questa quota.')}
            </AppText>
          ) : (
            quotes.map((quote) => {
              const isPlayable =
                row.odd !== null && row.odd !== undefined ? quote.value >= row.odd - 0.001 : false;

              return (
                <View key={quote.id} style={styles.booksRow}>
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
                      <View style={styles.booksTag}>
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
