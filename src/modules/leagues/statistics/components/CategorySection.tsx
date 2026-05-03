// File: src/modules/leagues/statistics/components/CategorySection.tsx
// Descrizione: Sezione UI per una singola categoria con top3 giocatori e azione "Mostra Altro".
// Responsabilità: Visualizzazione lista ridotta e azioni di navigazione/modal.
// Utilizzo: Composta nello screen delle statistiche di lega.

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';

// Import componenti/moduli interni
import { ls } from '../i18n/register';
import type { PlayerStat, StatisticsMode, TeamStat } from '../services/schemas';

import { PlayerRow, TeamRow } from './PlayerRow';

export function CategorySection({
  title,
  mode,
  items,
  format,
  onMore,
  onLess,
  onNavigateItem,
  loading = false,
  failed = false,
  expanded = false,
  expandedItems = [],
  onRetry,
  emptyTitle,
  emptySubtitle,
  testID,
}: {
  title: string;
  mode: StatisticsMode;
  items: Array<PlayerStat | TeamStat>;
  format: (v: number) => string;
  onMore: () => void;
  onLess: () => void;
  onNavigateItem: (id: string) => void;
  loading?: boolean;
  failed?: boolean;
  expanded?: boolean;
  expandedItems?: Array<PlayerStat | TeamStat>;
  onRetry?: () => void;
  emptyTitle?: string | undefined;
  emptySubtitle?: string | undefined;
  testID?: string | undefined;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      empty: ViewStyle;
      emptySubtitle: TextStyle;
      emptyText: TextStyle;
      header: TextStyle;
      moreBtn: TextStyle;
      moreBtnWrap: ViewStyle;
      moreButton: ViewStyle;
      skeletonRow: ViewStyle;
    } = {
      container: { marginBottom: theme.spacing.lg },
      empty: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        padding: theme.spacing.md,
      },
      emptySubtitle: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.xs,
        textAlign: 'center',
      },
      emptyText: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
      header: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.lg,
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
      },
      moreBtn: { fontFamily: theme.fonts.semibold, fontSize: theme.fontSizes.sm },
      moreBtnWrap: { alignItems: 'center', marginTop: theme.spacing.xs },
      moreButton: { alignSelf: 'center' },
      skeletonRow: {
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        height: Math.round(theme.fontSizes.lg * 2.4),
        marginBottom: theme.spacing.xs,
        opacity: 0.6,
      },
    };

    return next;
  }, [theme]);

  const list = expanded ? expandedItems : items;

  return (
    <View style={styles.container} testID={testID}>
      <Text style={styles.header}>{title}</Text>
      {loading ? (
        // Skeleton semplice: tre righe placeholder
        <View>
          {[0, 1, 2].map((i) => (
            <View
              key={`s-${i}`}
              style={styles.skeletonRow}
              accessibilityLabel={ls('skeletonRow', 'Caricamento riga giocatore')}
            />
          ))}
        </View>
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {failed
              ? ls('categoryError', 'Impossibile caricare questa categoria al momento')
              : (emptyTitle ?? `${ls('empty', 'Nessun dato disponibile')} ${title}`)}
          </Text>
          {!failed && emptySubtitle ? (
            <Text style={styles.emptySubtitle}>{emptySubtitle}</Text>
          ) : null}
        </View>
      ) : (
        list.map((p, i) =>
          mode === 'teams' ? (
            <TeamRow
              key={`${p.id}-${p.value}-${i}`}
              team={p as TeamStat}
              index={i}
              valueLabel={format(p.value)}
              onPress={onNavigateItem}
              testID={`league.statistics.team.${p.id}`}
            />
          ) : (
            <PlayerRow
              key={`${p.id}-${(p as PlayerStat).team_name}-${p.value}-${i}`}
              player={p as PlayerStat}
              index={i}
              valueLabel={format(p.value)}
              onPress={onNavigateItem}
              testID={`league.statistics.player.${p.id}`}
            />
          ),
        )
      )}
      {failed && (
        <View style={styles.moreBtnWrap}>
          <Button
            mode="text"
            onPress={onRetry ?? (() => {})}
            accessibilityLabel={ls('retryCategory', 'Riprova categoria')}
            testID="retry-category"
            textColor={theme.colors.textPrimary}
            labelStyle={styles.moreBtn}
            style={styles.moreButton}
          >
            {t('common.retry', 'Riprova')}
          </Button>
        </View>
      )}
      {items.length > 0 && !failed && (
        <View style={styles.moreBtnWrap}>
          <Button
            mode="text"
            onPress={expanded ? onLess : onMore}
            textColor={theme.colors.textPrimary}
            labelStyle={styles.moreBtn}
            style={styles.moreButton}
            {...(testID ? { testID: `${testID}.toggle` } : {})}
          >
            {expanded ? ls('less', 'Mostra Meno') : ls('more', 'Mostra Altro')}
          </Button>
        </View>
      )}
    </View>
  );
}

export const MemoCategorySection = memo(CategorySection);
