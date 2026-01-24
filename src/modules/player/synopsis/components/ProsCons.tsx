// File: src/modules/player/synopsis/components/ProsCons.tsx
// Descrizione: Presentazione dei pro e contro calcolati dall’hook.
// Responsabilità: Layout a due colonne con titoli e descrizioni.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import type { ProsCons } from '../hooks/useProsCons';
import { psy } from '../i18n/register';

/* eslint-disable react-native/no-unused-styles */
type Styles = {
  desc: TextStyle;
  divider: ViewStyle;
  dot: ViewStyle;
  empty: TextStyle;
  item: ViewStyle;
  row: ViewStyle;
  rowBetween: ViewStyle;
  rowContent: ViewStyle;
  section: ViewStyle;
  sectionTitle: TextStyle;
  title: TextStyle;
  wrapper: ViewStyle;
};

const createStyles = (theme: ReturnType<typeof useAppTheme>): Styles =>
  StyleSheet.create({
    desc: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.xs,
      lineHeight: 16,
      marginLeft: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    divider: {
      backgroundColor: theme.colors.border,
      marginHorizontal: theme.spacing.sm,
      width: StyleSheet.hairlineWidth,
    },
    dot: { borderRadius: 3, height: 6, marginRight: theme.spacing.sm, width: 6 },
    empty: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      fontStyle: 'italic',
      textAlign: 'center',
    },
    item: { marginBottom: theme.spacing.sm },
    row: { paddingVertical: theme.spacing.xs },
    rowBetween: { flexDirection: 'row' },
    rowContent: { alignItems: 'center', flexDirection: 'row' },
    section: { flex: 1, paddingHorizontal: theme.spacing.sm },
    sectionTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.sectionTitle.fontFamily,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    title: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.sm,
      textDecorationLine: 'underline',
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      padding: theme.spacing.lg,
    },
  });
/* eslint-enable react-native/no-unused-styles */

export function ProsCons({ data }: { data: ProsCons }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const proColor = '#00FF88';
  const conColor = '#ef4444';
  const [expanded, setExpanded] = useState<string | null>(null);

  const Section = ({
    title,
    color,
    items,
    keyPrefix,
    emptyLabel,
  }: {
    title: string;
    color: string;
    items: { title: string; description: string }[];
    keyPrefix: string;
    emptyLabel: string;
  }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
      {items.length === 0 ? (
        <Text style={styles.empty}>{emptyLabel}</Text>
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
    <View style={styles.wrapper}>
      <View style={styles.rowBetween}>
        <Section
          title={psy('pros', 'PRO')}
          color={proColor}
          items={data.pros}
          keyPrefix="pro"
          emptyLabel={psy('prosCons.emptyPros', 'Nessun pro identificato')}
        />
        <View style={styles.divider} />
        <Section
          title={psy('cons', 'CONTRO')}
          color={conColor}
          items={data.cons}
          keyPrefix="con"
          emptyLabel={psy('prosCons.emptyCons', 'Nessun contro identificato')}
        />
      </View>
    </View>
  );
}
