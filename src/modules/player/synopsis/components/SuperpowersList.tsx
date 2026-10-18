// File: src/modules/player/synopsis/components/SuperpowersList.tsx
// Descrizione: Sezione "Superpoteri": ranking del giocatore nel campionato (e nei Top 5 d'Europa) con badge-medaglia.
// Responsabilità: Presentare item strutturati con piazzamento, statistica e pill Europa; gestire stati empty/info/error.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import { Zap } from 'lucide-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';
import type { SuperpowerItem } from '../services/schemas';
import { withAlpha } from '../utils/color';

import { SynopsisCard } from './SynopsisCard';

function rankColor(rank: number, theme: ReturnType<typeof useAppTheme>): string {
  if (rank <= 1) return theme.colors.tierGold;
  if (rank === 2) return theme.colors.tierSilver;
  if (rank === 3) return theme.colors.tierBronze;
  return theme.colors.accent;
}

export function SuperpowersList({
  items,
  infoMessage,
  error,
  onRetry,
}: {
  items: SuperpowerItem[];
  infoMessage?: string;
  error?: boolean;
  onRetry?: () => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    badge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    badgeText: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    empty: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm, fontStyle: 'italic' },
    error: { color: theme.colors.danger, fontSize: theme.fontSizes.sm },
    euroPill: {
      backgroundColor: theme.colors.accentSoft,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    euroText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    list: { gap: theme.spacing.md },
    main: { flex: 1, minWidth: 0 },
    retry: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    rowBetween: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    stat: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, lineHeight: 20 },
    statBold: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
    statMuted: { color: theme.colors.textSecondary },
  });

  const hasItems = Array.isArray(items) && items.length > 0;

  let body: React.ReactNode;
  if (error && !hasItems) {
    body = (
      <View style={styles.rowBetween}>
        <Text style={styles.error}>{psy('superpowers.error', 'Impossibile caricare')}</Text>
        {onRetry ? (
          <Button
            mode="text"
            compact
            onPress={onRetry}
            accessibilityRole="button"
            labelStyle={styles.retry}
          >
            {t('common.retry', 'Riprova')}
          </Button>
        ) : null}
      </View>
    );
  } else if (!hasItems) {
    body = (
      <Text style={styles.empty}>
        {infoMessage ?? psy('superpowers.empty', 'Nessun superpotere')}
      </Text>
    );
  } else {
    body = (
      <View style={styles.list}>
        {items.map((item, idx) => {
          const color = rankColor(item.leagueRank, theme);
          return (
            <Animated.View
              key={item.metricKey}
              style={styles.row}
              entering={FadeInDown.duration(220).delay(idx * 40)}
            >
              <View
                style={[
                  styles.badge,
                  { backgroundColor: withAlpha(color, 0.16), borderColor: color },
                ]}
              >
                <Text style={[styles.badgeText, { color }]}>{item.leagueRank}°</Text>
              </View>
              <View style={styles.main}>
                <Text style={styles.stat} numberOfLines={2}>
                  <Text style={styles.statBold}>{item.statLabel}</Text>
                  {item.leagueName ? (
                    <Text style={styles.statMuted}>
                      {` ${psy('superpowers.inLeague', 'in {{league}}', { league: item.leagueName })}`}
                    </Text>
                  ) : null}
                </Text>
              </View>
              {item.euroRank ? (
                <View style={styles.euroPill}>
                  <Text style={styles.euroText}>
                    {psy('superpowers.europe', '{{rank}}° in Europa', { rank: item.euroRank })}
                  </Text>
                </View>
              ) : null}
            </Animated.View>
          );
        })}
      </View>
    );
  }

  return (
    <SynopsisCard
      icon={Zap}
      iconColor={theme.colors.warning}
      title={psy('superpowers.title', 'Superpoteri')}
    >
      {body}
    </SynopsisCard>
  );
}
