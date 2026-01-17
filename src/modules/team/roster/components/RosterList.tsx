// File: src/modules/team/roster/components/RosterList.tsx
// Descrizione: Lista virtualizzata del roster. Preferisce FlashList se disponibile, con FlatList fallback.
// Responsabilità: Gestire la renderizzazione efficiente del roster.
// Utilizzo: <RosterList data={players} />

// Import librerie di base
import React from 'react';
import { StyleSheet, View, Text } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';
import { VirtualList } from '@/shared/list/VirtualList';

import { tr } from '../i18n/register';
import type { Player } from '../types';

import { RosterCard } from './RosterCard';

export type RosterListProps = {
  data: Player[];
  grouped?: boolean;
  header?: React.ReactElement | null;
};

type GroupItem =
  | { kind: 'header'; key: string; label: string }
  | { kind: 'player'; key: string; player: Player };

const ROLE_ORDER: Array<{ role: Player['role']; label: string; key: string }> = [
  { role: 'Goalkeeper', label: tr('roles.goalkeeper', 'Portieri'), key: 'gk' },
  { role: 'Defender', label: tr('roles.defender', 'Difensori'), key: 'def' },
  { role: 'Midfielder', label: tr('roles.midfielder', 'Centrocampisti'), key: 'mid' },
  { role: 'Attacker', label: tr('roles.attacker', 'Attaccanti'), key: 'att' },
];

// Nome e ruolo: buildItems — costruisce items (header/righe) in base a raggruppamento.
function buildItems(data: Player[], grouped: boolean): GroupItem[] {
  if (!grouped) return data.map((p) => ({ kind: 'player', key: `p-${p.id}`, player: p }));

  const byRole: Record<string, Player[]> = {};
  for (const { role } of ROLE_ORDER) byRole[String(role)] = [];

  data.forEach((p) => {
    const r = p.role ?? '';
    if (!byRole[r]) byRole[r] = [];
    byRole[r].push(p);
  });

  const items: GroupItem[] = [];
  for (const { role, label, key } of ROLE_ORDER) {
    const list = byRole[String(role)] ?? [];
    if (list.length === 0) continue;
    items.push({ kind: 'header', key: `h-${key}`, label });
    for (const p of list) items.push({ kind: 'player', key: `p-${p.id}`, player: p });
  }
  return items;
}

// Nome e ruolo: RosterList — lista virtualizzata del roster.
// Quando viene usata: nello screen della tab del roster.
// Note tecniche: usa VirtualList; stima dimensioni item e separatori leggeri.
export function RosterList({ data, grouped = false, header }: RosterListProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    content: { paddingBottom: theme.spacing.lg },
    headerText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.4,
    },
    headerWrap: { paddingBottom: theme.spacing.xs, paddingTop: theme.spacing.sm },
    sep: { height: theme.spacing.sm },
  });
  const items = buildItems(data, grouped);

  // Render JSX
  return (
    <VirtualList<GroupItem>
      data={items}
      keyExtractor={(item) => item.key}
      estimatedItemSize={grouped ? 96 : 84}
      // Migliora performance su liste lunghe quando non raggruppate
      getItemLayout={
        !grouped
          ? (_data: GroupItem[] | null, index: number) => ({
              length: 84,
              offset: 84 * index,
              index,
            })
          : undefined
      }
      removeClippedSubviews={!grouped}
      renderItem={({ item }) =>
        item.kind === 'header' ? (
          <View style={styles.headerWrap}>
            <Text style={styles.headerText}>{item.label}</Text>
          </View>
        ) : (
          <RosterCard player={item.player} />
        )
      }
      // Keep light spacing between rows; headers include their own padding
      ItemSeparatorComponent={() => <View style={styles.sep} />}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header ?? undefined}
    />
  );
}
