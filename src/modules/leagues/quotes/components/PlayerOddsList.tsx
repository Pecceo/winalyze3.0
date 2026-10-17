// File: src/modules/leagues/quotes/components/PlayerOddsList.tsx
// Descrizione: Lista quote per mercati giocatore (Marcatori, Ammoniti, Tiri…): ricerca +
//   righe per giocatore ordinate per quota migliore, con confronto bookmaker espandibile.
// Responsabilità: Presentazionale su OutcomeGroup[] di tipo player.

import { ChevronDown, Search } from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';
import type { OutcomeGroup } from '../utils/outcomeModel';

const MAX_VISIBLE = 60;

function PlayerRow({ group }: { group: OutcomeGroup }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = group.books.length > 1;

  return (
    <View style={styles.row}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${group.notation} ${group.best.bookmakerName} ${group.best.value.toFixed(2)}`}
        disabled={!canExpand}
        onPress={() => canExpand && setExpanded((prev) => !prev)}
        testID={`quotes.player.${group.key}`}
      >
        <View style={styles.rowInner}>
          <View style={styles.nameWrap}>
            <Text style={styles.name} numberOfLines={1}>
              {group.notation}
            </Text>
            {group.subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {group.subtitle}
              </Text>
            ) : null}
          </View>
          <View style={styles.valueWrap}>
            <Text style={styles.value}>{group.best.value.toFixed(2)}</Text>
            <Text style={styles.book} numberOfLines={1}>
              {group.best.bookmakerName}
            </Text>
          </View>
          {canExpand ? (
            <ChevronDown
              size={16}
              color={tokens.colors.textMuted}
              style={expanded ? styles.chevronOpen : undefined}
            />
          ) : (
            <View style={styles.chevronSpacer} />
          )}
        </View>
      </TouchableRipple>

      {expanded ? (
        <View style={styles.grid}>
          {group.books.map((book, index) => (
            <View key={book.bookmakerId} style={[styles.tile, index === 0 && styles.tileBest]}>
              <Text style={styles.tileBook} numberOfLines={1}>
                {book.bookmakerName}
              </Text>
              <Text style={[styles.tileValue, index === 0 && styles.tileValueBest]}>
                {book.value.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export const PlayerOddsList = memo(function PlayerOddsList({ groups }: { groups: OutcomeGroup[] }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((group) => group.notation.toLowerCase().includes(q));
  }, [groups, query]);

  const visible = filtered.slice(0, MAX_VISIBLE);
  const hiddenCount = filtered.length - visible.length;

  return (
    <View testID="quotes.playerOdds">
      <View style={styles.searchWrap}>
        <Search size={16} color={tokens.colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={lq('player.search', 'Cerca giocatore…')}
          placeholderTextColor={tokens.colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          testID="quotes.player.search"
        />
      </View>

      {visible.map((group) => (
        <PlayerRow key={group.key} group={group} />
      ))}

      {hiddenCount > 0 ? (
        <Text style={styles.moreHint}>
          {lq('player.more', `+${hiddenCount} — affina con la ricerca`, { count: hiddenCount })}
        </Text>
      ) : null}
    </View>
  );
});

PlayerOddsList.displayName = 'PlayerOddsList';

const styles = StyleSheet.create({
  book: {
    color: tokens.colors.textMuted,
    fontSize: 11,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  chevronSpacer: {
    width: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
  },
  moreHint: {
    color: tokens.colors.textMuted,
    fontSize: 12,
    paddingVertical: tokens.spacing.sm,
    textAlign: 'center',
  },
  name: {
    color: tokens.colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  nameWrap: {
    flex: 1,
    paddingRight: tokens.spacing.sm,
  },
  row: {
    borderBottomColor: tokens.colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowInner: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  searchInput: {
    color: tokens.colors.text,
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  searchWrap: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surfaceAlt,
    borderRadius: tokens.radius.md,
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  subtitle: {
    color: tokens.colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  tile: {
    backgroundColor: tokens.colors.surfaceAlt,
    borderRadius: tokens.radius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minWidth: '47%',
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  tileBest: {
    backgroundColor: tokens.colors.accentSoft,
  },
  tileBook: {
    color: tokens.colors.textDim,
    flexShrink: 1,
    fontSize: 12,
    paddingRight: tokens.spacing.sm,
  },
  tileValue: {
    color: tokens.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  tileValueBest: {
    color: tokens.colors.accent,
  },
  value: {
    color: tokens.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  valueWrap: {
    alignItems: 'flex-end',
    paddingRight: tokens.spacing.xs,
  },
});
