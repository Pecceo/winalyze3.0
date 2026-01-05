// File: src/modules/leagues/quotes/components/steps/Step7.tsx
// Descrizione: Step 7 - Visualizzazione e ranking quote bookmaker.
// Responsabilità: Applicare filtro, ranking e mostrare lista quote.
// Utilizzo: <Step7 {...propsStep7} />

// Core
import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Components
import { BookmakersList } from '../../components/BookmakersList';
import { LoadingState } from '../../components/LoadingState';
// Constants
import { tokens } from '../../constants/tokens';
import { lq } from '../../i18n/register';
// Services
import { rankBookmakers } from '../../services';
import type { QuoteFilter } from '../../services/adapters';
// Types
import type { Bookmaker } from '../../services/schemas';

const styles = StyleSheet.create({
  filterChip: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
  },
  filterChipDisabled: {
    borderColor: tokens.colors.textMuted,
    opacity: 0.6,
  },
  filterChipSelected: { borderColor: tokens.colors.highlight },
  filterRow: {
    columnGap: tokens.spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: tokens.spacing.lg,
    rowGap: tokens.spacing.sm,
  },
  labelText: { color: tokens.colors.text },
  labelTextDisabled: { color: tokens.colors.textMuted },
  sectionPad: { padding: tokens.spacing.lg },
  title: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: tokens.spacing.lg,
  },
});

const ALL_FILTERS: QuoteFilter[] = ['1', 'X', '2', 'Under', 'Over'];

export type Step7Props = {
  bookmakers: Bookmaker[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  filter: QuoteFilter | null;
  setFilter: (f: QuoteFilter | null) => void;
  betType: '1X2' | 'Under/Over' | null;
  category: 'Partita' | 'Squadra' | 'Giocatore' | null;
  filters: QuoteFilter[];
};

function Step7Base({
  bookmakers,
  isLoading,
  isError,
  onRetry,
  filter,
  setFilter,
  betType: _betType,
  category: _category,
  filters,
}: Step7Props) {
  const ranked = filter ? rankBookmakers(bookmakers, filter) : bookmakers;
  const itemsWithBestFlag = ranked.map((bk, index) => ({
    ...bk,
    isBest: index === 0,
  }));
  const filterPrefix = lq('filterQuotePrefix', 'Filtra quote');

  return (
    <View style={styles.sectionPad}>
      <Text accessibilityRole="header" style={styles.title}>
        {lq('bookmakers', 'Quote Bookmaker')}
      </Text>
      <View style={styles.filterRow}>
        {ALL_FILTERS.map((f) => {
          const isAllowed = filters.includes(f);
          const selected = filter === f && isAllowed;
          const disabled = !isAllowed;
          return (
            <Chip
              key={f}
              mode="outlined"
              compact
              accessibilityRole="button"
              accessibilityLabel={`${filterPrefix} ${f}`}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => setFilter(f)}
              style={[
                styles.filterChip,
                selected && styles.filterChipSelected,
                disabled && styles.filterChipDisabled,
              ]}
              textStyle={[styles.labelText, disabled && styles.labelTextDisabled]}
            >
              {f}
            </Chip>
          );
        })}
      </View>
      <QueryState
        isLoading={isLoading}
        error={isError ? lq('error.generic', 'Si è verificato un errore') : null}
        isEmpty={ranked.length === 0}
        renderLoading={() => <LoadingState />}
        renderError={(error) => (
          <AppErrorState
            title={
              typeof error === 'string'
                ? error
                : lq('error.generic', 'Si è verificato un errore')
            }
            onRetry={onRetry}
            retryLabel={lq('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
          />
        )}
        renderEmpty={() => (
          <AppEmptyState
            title={lq('emptyBookmakers', 'Nessuna quota disponibile')}
            subtitle={lq('emptyBookmakersSubtitle', 'Aggiorna le quote o prova un filtro diverso')}
            actionLabel={lq('retry', 'Riprova')}
            onAction={onRetry}
          />
        )}
      >
        <BookmakersList
          items={
            itemsWithBestFlag as Array<
              Bookmaker & { currentOdd?: number; currentLine?: number | null; isBest?: boolean }
            >
          }
        />
      </QueryState>
    </View>
  );
}
export const Step7 = memo(Step7Base);
