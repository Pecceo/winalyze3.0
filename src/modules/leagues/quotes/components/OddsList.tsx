import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';
import { sortOddsRows } from '../services/adapters';
import type { OddsRow } from '../services/schemas';

type OddsGroup = {
  key: string;
  sortOrder: number | null;
  displayLabel: string;
  best: OddsRow;
  others: OddsRow[];
};

const ALT_TILE_BG = 'rgba(255,255,255,0.04)';
const BEST_TILE_BG = 'rgba(255,255,255,0.05)';
const CHIP_BG = 'rgba(255,255,255,0.08)';

const styles = StyleSheet.create({
  altGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
  altTile: {
    backgroundColor: ALT_TILE_BG,
    borderRadius: tokens.radius.md,
    minWidth: '47%',
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  altTileBookmaker: {
    color: tokens.colors.textDim,
    fontSize: 11,
    marginBottom: 2,
  },
  altTileValue: {
    color: tokens.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  bestTile: {
    alignItems: 'flex-end',
    backgroundColor: BEST_TILE_BG,
    borderRadius: tokens.radius.md,
    minWidth: 116,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  bestTileBookmaker: {
    color: tokens.colors.textDim,
    fontSize: 11,
    marginBottom: 2,
  },
  bestTileValue: {
    color: tokens.colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.md,
    borderWidth: 0,
    marginBottom: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: CHIP_BG,
    borderRadius: 999,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 4,
  },
  chipText: {
    color: tokens.colors.text,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  cta: {
    color: tokens.colors.textDim,
    fontSize: 11,
    marginTop: 6,
  },
  groupBody: {
    borderTopColor: tokens.colors.divider,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
  },
  groupRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  leftCol: {
    flex: 1,
    paddingRight: tokens.spacing.sm,
  },
  line: {
    color: tokens.colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
});

function normalizeKey(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-');
}

function toBetNotation(raw: string): string {
  return raw
    .replace(/\b(draw|tie)\b/gi, 'X')
    .replace(/\baway\b/gi, '2')
    .replace(/\bhome\b/gi, '1')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

function getDisplayLabel(row: OddsRow): string {
  const base = row.label?.trim() || row.name?.trim() || '—';
  return toBetNotation(base);
}

function getGroupKey(row: OddsRow): string {
  if (row.sort_order !== null && row.sort_order !== undefined) return `so:${row.sort_order}`;
  return `so:null:${normalizeKey(getDisplayLabel(row))}`;
}

function mapRowsToGroups(rows: OddsRow[]): OddsGroup[] {
  const grouped = new Map<string, OddsRow[]>();

  for (const row of sortOddsRows(rows)) {
    const key = getGroupKey(row);
    const bucket = grouped.get(key) ?? [];
    bucket.push(row);
    grouped.set(key, bucket);
  }

  const groups = Array.from(grouped.entries()).map(([key, items]) => {
    const sortedItems = sortOddsRows(items);
    return {
      key,
      sortOrder: sortedItems[0]?.sort_order ?? null,
      displayLabel: getDisplayLabel(sortedItems[0]!),
      best: sortedItems[0]!,
      others: sortedItems.slice(1),
    };
  });

  groups.sort((a, b) => {
    const aSort = a.sortOrder;
    const bSort = b.sortOrder;

    if (aSort !== null && bSort !== null && aSort !== bSort) return aSort - bSort;
    if (aSort !== null && bSort === null) return -1;
    if (aSort === null && bSort !== null) return 1;

    if (b.best.value !== a.best.value) return b.best.value - a.best.value;
    return a.displayLabel.localeCompare(b.displayLabel, 'it', { sensitivity: 'base' });
  });

  return groups;
}

export function OddsList({ items }: { items: OddsRow[] }) {
  const groups = useMemo(() => mapRowsToGroups(items), [items]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setExpanded((prev) =>
      groups.reduce<Record<string, boolean>>((acc, group) => {
        acc[group.key] = prev[group.key] ?? false;
        return acc;
      }, {}),
    );
  }, [groups]);

  return (
    <View>
      {groups.map((group) => {
        const isOpen = Boolean(expanded[group.key]);
        const canExpand = group.others.length > 0;

        return (
          <View
            key={group.key}
            style={styles.card}
            testID={`odds-group-${normalizeKey(group.key)}`}
          >
            <TouchableRipple
              accessibilityRole="button"
              accessibilityLabel={`${group.displayLabel} ${group.best.bookmaker_name} ${group.best.value.toFixed(2)}`}
              disabled={!canExpand}
              onPress={() => {
                if (!canExpand) return;
                setExpanded((prev) => ({ ...prev, [group.key]: !prev[group.key] }));
              }}
              testID={`odd-${group.best.id}`}
            >
              <View style={styles.groupRow}>
                <View style={styles.leftCol}>
                  <View style={styles.chip}>
                    <Text style={styles.chipText}>{group.displayLabel}</Text>
                  </View>
                  {group.best.line !== null &&
                  group.best.line !== undefined &&
                  group.best.line !== 0 ? (
                    <Text
                      style={styles.line}
                    >{`${lq('label.linea', 'Linea')} ${group.best.line}`}</Text>
                  ) : null}
                  {canExpand ? (
                    <Text style={styles.cta}>
                      {isOpen
                        ? lq('odds.collapse', 'Nascondi quote')
                        : lq('odds.expand', `Mostra altre ${group.others.length} quote`, {
                            count: group.others.length,
                          })}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.bestTile}>
                  <Text numberOfLines={1} style={styles.bestTileBookmaker}>
                    {group.best.bookmaker_name}
                  </Text>
                  <Text style={styles.bestTileValue}>{group.best.value.toFixed(2)}</Text>
                </View>
              </View>
            </TouchableRipple>

            {isOpen ? (
              <View style={styles.groupBody}>
                <View style={styles.altGrid}>
                  {group.others.map((row) => (
                    <View key={row.id} style={styles.altTile}>
                      <Text numberOfLines={1} style={styles.altTileBookmaker}>
                        {row.bookmaker_name}
                      </Text>
                      <Text style={styles.altTileValue}>{row.value.toFixed(2)}</Text>
                      {row.line !== null && row.line !== undefined && row.line !== 0 ? (
                        <Text
                          style={styles.line}
                        >{`${lq('label.linea', 'Linea')} ${row.line}`}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
