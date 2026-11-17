// File: src/modules/leagues/matchday/components/RoundGridSheet.tsx
// Descrizione: Bottom-sheet con griglia delle giornate: giocate (attenuate), corrente (accent),
//   future (normali), selezionata (bordo). Fallback lista verticale per round non numerici (coppe).
// Responsabilità: Presentazionale; selezione round e chiusura.
// Utilizzo: aperto dal selettore giornata di MatchdayScreen.

import React, { memo, useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';

import { md } from '../i18n/register';

const SHEET_BACKDROP = 'rgba(0, 0, 0, 0.64)';
const GRID_COLUMNS = 6;

export type RoundGridSheetProps = {
  visible: boolean;
  rounds: string[];
  currentRound: string;
  defaultRound: string | null;
  formatRoundLabel: (round: string) => string;
  roundCellLabel?: (round: string) => string;
  isNumericRound?: (round: string) => boolean;
  onSelect: (round: string) => void;
  onClose: () => void;
};

function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const [, red, green, blue] = m;
  if (!red || !green || !blue) return hex;
  const r = parseInt(red, 16);
  const g = parseInt(green, 16);
  const b = parseInt(blue, 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const RoundGridSheet = memo(function RoundGridSheet({
  visible,
  rounds,
  currentRound,
  defaultRound,
  formatRoundLabel,
  roundCellLabel,
  isNumericRound,
  onSelect,
  onClose,
}: RoundGridSheetProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  // Griglia solo se tutti i round sono numerici (campionati); coppe -> lista verticale.
  const isNumericSet = useMemo(
    () => rounds.length > 0 && rounds.every((round) => isNumericRound?.(round) ?? /^\d+$/.test(round.trim())),
    [isNumericRound, rounds],
  );
  const defaultIndex = defaultRound ? rounds.indexOf(defaultRound) : -1;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          backgroundColor: SHEET_BACKDROP,
          flex: 1,
          justifyContent: 'flex-end',
        },
        cell: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          flexBasis: `${100 / GRID_COLUMNS}%`,
          flexGrow: 0,
          justifyContent: 'center',
          paddingVertical: theme.spacing.sm + 2,
        },
        cellCurrent: {
          backgroundColor: withAlpha(theme.colors.accent, 0.16),
          borderColor: theme.colors.accent,
        },
        cellPlayed: { opacity: 0.55 },
        cellSelected: { borderColor: theme.colors.textPrimary },
        cellText: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
        },
        cellTextCurrent: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
        grid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          justifyContent: 'flex-start',
          paddingHorizontal: theme.spacing.md,
        },
        gridCellWrap: {
          flexBasis: `${100 / GRID_COLUMNS - 2}%`,
          flexGrow: 1,
          maxWidth: `${100 / GRID_COLUMNS + 2}%`,
        },
        legendDot: { borderRadius: 3, borderWidth: 1, height: 10, width: 10 },
        legendDotCurrent: {
          backgroundColor: withAlpha(theme.colors.accent, 0.16),
          borderColor: theme.colors.accent,
        },
        legendDotFuture: {
          backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
          borderColor: theme.colors.border,
        },
        legendDotPlayed: {
          backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
          borderColor: theme.colors.border,
          opacity: 0.55,
        },
        legendItem: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
        legendRow: {
          flexDirection: 'row',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.md,
          paddingTop: theme.spacing.md,
        },
        legendText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
        listItem: {
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        listItemSelected: { backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface },
        listItemText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
        listItemTextSelected: { fontFamily: theme.fonts.bold },
        scroll: { maxHeight: '100%' },
        sheet: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderTopLeftRadius: theme.radius.xl,
          borderTopRightRadius: theme.radius.xl,
          borderWidth: StyleSheet.hairlineWidth,
          maxHeight: '68%',
          paddingTop: theme.spacing.md,
          width: '100%',
        },
        sheetContent: {},
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
          paddingBottom: theme.spacing.md,
          paddingHorizontal: theme.spacing.md,
        },
      }),
    [theme],
  );

  const gridContentStyle = useMemo(
    () => ({ paddingBottom: insets.bottom + theme.spacing.lg }),
    [insets.bottom, theme.spacing.lg],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={md('sheet.close', 'Chiudi')}
        testID="matchday.roundSheet.backdrop"
      >
        <Pressable style={styles.sheet} onPress={() => {}} testID="matchday.roundSheet">
          <Text style={styles.title}>{md('sheet.title', 'Scegli la giornata')}</Text>
          <ScrollView style={styles.scroll} contentContainerStyle={gridContentStyle}>
            {isNumericSet ? (
              <>
                <View style={styles.grid}>
                  {rounds.map((round, index) => {
                    const isSelected = round === currentRound;
                    const isDefault = round === defaultRound;
                    const isPlayed = defaultIndex >= 0 && index < defaultIndex;
                    return (
                      <Pressable
                        key={round}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={formatRoundLabel(round)}
                        onPress={() => onSelect(round)}
                        style={[
                          styles.cell,
                          styles.gridCellWrap,
                          isPlayed ? styles.cellPlayed : null,
                          isDefault ? styles.cellCurrent : null,
                          isSelected && !isDefault ? styles.cellSelected : null,
                        ]}
                        testID={`matchday.roundCell.${round}`}
                      >
                        <Text style={[styles.cellText, isDefault ? styles.cellTextCurrent : null]}>
                          {roundCellLabel?.(round) ?? formatRoundLabel(round)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.legendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, styles.legendDotPlayed]} />
                    <Text style={styles.legendText}>{md('sheet.played', 'giocata')}</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, styles.legendDotCurrent]} />
                    <Text style={styles.legendText}>{md('sheet.current', 'corrente')}</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, styles.legendDotFuture]} />
                    <Text style={styles.legendText}>{md('sheet.future', 'futura')}</Text>
                  </View>
                </View>
              </>
            ) : (
              rounds.map((round) => {
                const isSelected = round === currentRound;
                return (
                  <Pressable
                    key={round}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => onSelect(round)}
                    style={[styles.listItem, isSelected ? styles.listItemSelected : null]}
                    testID={`matchday.roundCell.${round}`}
                  >
                    <Text
                      style={[styles.listItemText, isSelected ? styles.listItemTextSelected : null]}
                    >
                      {formatRoundLabel(round)}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

RoundGridSheet.displayName = 'RoundGridSheet';
