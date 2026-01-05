// File: src/modules/player/synopsis/components/ProsCons.tsx
// Descrizione: Presentazione dei pro e contro calcolati dall’hook.
// Responsabilità: Layout a due colonne con titoli e descrizioni.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { colors, spacing, shadows } from '../constants/ui';
import type { ProsCons } from '../hooks/useProsCons';
import { psy } from '../i18n/register';

export function ProsCons({ data }: { data: ProsCons }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const Section = ({
    title,
    color,
    items,
    keyPrefix,
  }: {
    title: string;
    color: string;
    items: { title: string; description: string }[];
    keyPrefix: string;
  }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
      {items.length === 0 ? (
        <Text style={styles.empty}>—</Text>
      ) : (
        items.map((item, idx) => {
          const key = `${keyPrefix}-${idx}`;
          const isOpen = expanded === key;
          return (
            <View key={key} style={styles.item}>
              <TouchableRipple onPress={() => setExpanded(isOpen ? null : key)} style={styles.row}>
                <View style={styles.rowContent}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <Text style={styles.title}>{item.title}</Text>
                </View>
              </TouchableRipple>
              {isOpen && <Text style={styles.desc}>{item.description}</Text>}
            </View>
          );
        })
      )}
    </View>
  );

  return (
    <View style={[styles.wrapper, shadows.base]}>
      <View style={styles.rowBetween}>
        <Section title={psy('pros', 'PRO')} color={colors.accent} items={data.pros} keyPrefix="pro" />
        <View style={styles.divider} />
        <Section title={psy('cons', 'CONTRO')} color={colors.danger} items={data.cons} keyPrefix="con" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desc: { color: colors.text, fontSize: 12, lineHeight: 16, marginLeft: 14, marginTop: spacing.xs },
  divider: { backgroundColor: colors.divider, marginHorizontal: spacing.sm, width: 1 },
  dot: { borderRadius: 3, height: 6, marginRight: spacing.sm, width: 6 },
  empty: { color: colors.muted, fontSize: 12, fontStyle: 'italic', textAlign: 'center' },
  item: { marginBottom: spacing.sm },
  row: { paddingVertical: spacing.xs },
  rowBetween: { flexDirection: 'row' },
  rowContent: { alignItems: 'center', flexDirection: 'row' },
  section: { flex: 1, paddingHorizontal: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: spacing.sm, textAlign: 'center' },
  title: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  wrapper: { backgroundColor: colors.bg, borderRadius: 12, padding: spacing.lg },
});
