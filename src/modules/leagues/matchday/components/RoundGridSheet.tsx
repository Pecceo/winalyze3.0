// File: src/modules/leagues/matchday/components/RoundGridSheet.tsx
// Descrizione: Bottom-sheet con griglia delle giornate: giocate (attenuate), corrente (accent),
//   future (normali), selezionata (bordo). Fallback lista verticale per round non numerici (coppe).
// Responsabilità: Presentazionale; selezione round e chiusura.
// Utilizzo: aperto dal selettore giornata di MatchdayScreen.

import { X } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';

import { md } from '../i18n/register';

const SHEET_BACKDROP = 'rgba(0, 0, 0, 0.64)';
const GRID_COLUMNS = 8;

export type RoundGridSheetProps = {
  visible: boolean;
  rounds: string[];
  currentRound: string;
  defaultRound: string | null;
  formatRoundLabel: (round: string) => string;
  stageKeyForRound?: (round: string) => string;
  stageLabelForRound?: (round: string) => string;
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
  stageKeyForRound,
  stageLabelForRound,
  roundCellLabel,
  isNumericRound,
  onSelect,
  onClose,
}: RoundGridSheetProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  // Grouping keeps the same sheet across leagues while allowing numbered
  // league rounds and named cup/playoff rounds to use the appropriate control.
  const roundGroups = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; rounds: string[] }>();
    rounds.forEach((round) => {
      const key = stageKeyForRound?.(round) ?? 'all-rounds';
      const existing = groups.get(key);
      if (existing) {
        existing.rounds.push(round);
      } else {
        groups.set(key, {
          key,
          label: stageLabelForRound?.(round) ?? '',
          rounds: [round],
        });
      }
    });
    return [...groups.values()].map((group) => ({
      ...group,
      isNumeric: group.rounds.every((round) =>
        isNumericRound?.(round) ?? /^\d+$/.test(round.trim()),
      ),
    }));
  }, [isNumericRound, rounds, stageKeyForRound, stageLabelForRound]);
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
          minHeight: 44,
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
        closeButton: {
          alignItems: 'center',
          borderColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: 40,
          justifyContent: 'center',
          width: 40,
        },
        grid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.xs,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.sm,
        },
        gridCellWrap: {
          flexBasis: `${100 / GRID_COLUMNS - 1.5}%`,
          flexGrow: 1,
          maxWidth: `${100 / GRID_COLUMNS}%`,
        },
        handle: {
          alignSelf: 'center',
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          height: 4,
          marginBottom: theme.spacing.md,
          width: 44,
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
          borderColor: withAlpha(theme.colors.accent, 0.48),
          borderTopLeftRadius: theme.radius.xl,
          borderTopRightRadius: theme.radius.xl,
          borderWidth: StyleSheet.hairlineWidth,
          maxHeight: '76%',
          paddingTop: theme.spacing.md,
          width: '100%',
        },
        sheetHeader: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
        },
        stageGroup: {
          backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          marginBottom: theme.spacing.md,
          marginHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
        },
        stageHeading: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
          marginBottom: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
        },
        title: {
          color: theme.colors.textPrimary,
          flex: 1,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.xl,
          paddingBottom: theme.spacing.md,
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
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.title}>{md('sheet.title', 'Scegli la giornata')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={md('sheet.close', 'Chiudi')}
              onPress={onClose}
              style={styles.closeButton}
              testID="matchday.roundSheet.close"
            >
              <X color={theme.colors.textPrimary} size={22} />
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={gridContentStyle}>
            {roundGroups.map((group) => (
              <View key={group.key} style={styles.stageGroup}>
                {group.label ? <Text style={styles.stageHeading}>{group.label}</Text> : null}
                {group.isNumeric ? (
                  <>
                    <View style={styles.grid} testID={`matchday.roundGrid.${group.key}`}>
                      {group.rounds.map((round) => {
                        const isSelected = round === currentRound;
                        const isDefault = round === defaultRound;
                        const roundIndex = rounds.indexOf(round);
                        const isPlayed = defaultIndex >= 0 && roundIndex < defaultIndex;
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
                    {group.key === roundGroups[0]?.key ? (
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
                    ) : null}
                  </>
                ) : (
                  <View key={`${group.key}-list`} testID={`matchday.roundList.${group.key}`}>
                    {group.rounds.map((round) => {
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
                    })}
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

RoundGridSheet.displayName = 'RoundGridSheet';
