// File: src/modules/team/roster/components/RosterList.tsx
// Descrizione: Lista virtualizzata del roster con intestazioni di reparto colorate e conteggio.
// Responsabilità: Gestire la renderizzazione efficiente del roster.
// Utilizzo: <RosterList data={players} grouped />

// Import librerie di base
import React, { memo, useCallback, useMemo } from 'react';
import { View, Text } from 'react-native';
import type { ViewStyle } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';
import { VirtualList } from '@/shared/list/VirtualList';

import { tr } from '../i18n/register';
import type { Player } from '../types';
import type { RoleAccentPalette, RoleKey } from '../utils/roster';

import { RosterCard } from './RosterCard';

export type RosterListProps = {
  data: Player[];
  grouped?: boolean;
  header?: React.ReactElement | null;
};

type GroupItem =
  | { kind: 'header'; key: string; label: string; count: number; color: string }
  | { kind: 'player'; key: string; player: Player };

const ROLE_DEFS: Array<{
  role: Player['role'];
  i18nKey: string;
  fallback: string;
  roleKey: RoleKey;
}> = [
  { role: 'Goalkeeper', i18nKey: 'roles.goalkeeper', fallback: 'Portieri', roleKey: 'GK' },
  { role: 'Defender', i18nKey: 'roles.defender', fallback: 'Difensori', roleKey: 'DEF' },
  { role: 'Midfielder', i18nKey: 'roles.midfielder', fallback: 'Centrocampisti', roleKey: 'MID' },
  { role: 'Attacker', i18nKey: 'roles.attacker', fallback: 'Attaccanti', roleKey: 'ATT' },
];

// Nome e ruolo: buildItems — costruisce items (header/righe) in base a raggruppamento.
function buildItems(data: Player[], grouped: boolean, palette: RoleAccentPalette): GroupItem[] {
  if (!grouped) return data.map((p) => ({ kind: 'player', key: `p-${p.id}`, player: p }));

  const byRole: Record<string, Player[]> = {};
  for (const { role } of ROLE_DEFS) byRole[String(role)] = [];

  data.forEach((p) => {
    const r = p.role ?? '';
    if (!byRole[r]) byRole[r] = [];
    byRole[r].push(p);
  });

  const items: GroupItem[] = [];
  for (const { role, i18nKey, fallback, roleKey } of ROLE_DEFS) {
    const list = byRole[String(role)] ?? [];
    if (list.length === 0) continue;
    items.push({
      kind: 'header',
      key: `h-${roleKey}`,
      label: tr(i18nKey, fallback),
      count: list.length,
      color: palette[roleKey],
    });
    for (const p of list) items.push({ kind: 'player', key: `p-${p.id}`, player: p });
  }
  return items;
}

const rosterItemKeyExtractor = (item: GroupItem) => item.key;
const getUngroupedItemLayout = (_data: ArrayLike<GroupItem> | null | undefined, index: number) => ({
  length: 84,
  offset: 84 * index,
  index,
});

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    content: { paddingBottom: theme.spacing.lg },
    headerBar: { borderRadius: 2, height: theme.fontSizes.sm, width: 3 },
    headerCount: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    headerText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    headerWrap: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
      paddingTop: theme.spacing.md,
    },
    sep: { height: theme.spacing.sm },
  }) as const;

type RosterRowProps = {
  item: GroupItem;
  styles: ReturnType<typeof createStyles>;
};

const RosterRow = memo(function RosterRow({ item, styles }: RosterRowProps) {
  const headerBarColor = useMemo<ViewStyle>(
    () => ({ backgroundColor: item.kind === 'header' ? item.color : undefined }),
    [item],
  );

  if (item.kind === 'player') {
    return <RosterCard player={item.player} />;
  }

  return (
    <View style={styles.headerWrap}>
      <View style={[styles.headerBar, headerBarColor]} />
      <Text style={styles.headerText}>{item.label}</Text>
      <Text style={styles.headerCount}>{item.count}</Text>
    </View>
  );
});

// Nome e ruolo: RosterList — lista virtualizzata del roster.
// Quando viene usata: nello screen della tab del roster.
// Note tecniche: usa VirtualList; stima dimensioni item e separatori leggeri.
export function RosterList({ data, grouped = false, header }: RosterListProps) {
  const theme = useAppTheme();
  const palette = useMemo<RoleAccentPalette>(
    () => ({
      GK: theme.colors.warning,
      DEF: theme.colors.info,
      MID: theme.colors.success,
      ATT: theme.colors.danger,
    }),
    [theme.colors.danger, theme.colors.info, theme.colors.success, theme.colors.warning],
  );
  const styles = useMemo(() => createStyles(theme), [theme]);
  const items = useMemo(() => buildItems(data, grouped, palette), [data, grouped, palette]);
  const renderItem = useCallback(
    ({ item }: { item: GroupItem }) => <RosterRow item={item} styles={styles} />,
    [styles],
  );
  const renderSeparator = useCallback(() => <View style={styles.sep} />, [styles.sep]);

  // Render JSX
  return (
    <VirtualList<GroupItem>
      data={items}
      keyExtractor={rosterItemKeyExtractor}
      estimatedItemSize={grouped ? 96 : 84}
      // Migliora performance su liste lunghe quando non raggruppate
      getItemLayout={!grouped ? getUngroupedItemLayout : undefined}
      removeClippedSubviews={!grouped}
      renderItem={renderItem}
      // Keep light spacing between rows; headers include their own padding
      ItemSeparatorComponent={renderSeparator}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header ?? undefined}
    />
  );
}
