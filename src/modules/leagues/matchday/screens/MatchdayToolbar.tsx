// File: src/modules/leagues/matchday/screens/MatchdayToolbar.tsx
// Descrizione: Controlli di navigazione e selezione del turno della matchday.

import { ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { md } from '../i18n/register';

type ToolbarStyles = {
  arrowButton: ViewStyle;
  arrowButtonDisabled: ViewStyle;
  container: ViewStyle;
  roundButton: ViewStyle;
  roundLabelRow: ViewStyle;
  roundSubtitle: TextStyle;
  roundTitle: TextStyle;
};

type MatchdayToolbarProps = {
  nextRound?: string;
  onOpenRoundSelector: () => void;
  onSelectRound: (round: string) => void;
  prevRound?: string;
  roundLabel: string;
  roundSubtitle: string | null;
  sheetVisible: boolean;
  styles: ToolbarStyles;
};

export function MatchdayToolbar({
  nextRound,
  onOpenRoundSelector,
  onSelectRound,
  prevRound,
  roundLabel,
  roundSubtitle,
  sheetVisible,
  styles,
}: MatchdayToolbarProps) {
  const theme = useAppTheme();
  const arrowSize = Math.round(theme.fontSizes.lg);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={md('selectRoundPrev', 'Seleziona giornata precedente')}
        accessibilityState={{ disabled: !prevRound }}
        testID="matchday.prevRoundButton"
        disabled={!prevRound}
        onPress={() => prevRound && onSelectRound(prevRound)}
        style={[styles.arrowButton, !prevRound ? styles.arrowButtonDisabled : null]}
      >
        <ChevronLeft
          size={arrowSize}
          color={prevRound ? theme.colors.textPrimary : theme.colors.textMuted}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onOpenRoundSelector}
        accessibilityLabel={md('selectRound', 'Seleziona giornata')}
        accessibilityHint={md('selectRoundHint', 'Apri la griglia per scegliere la giornata')}
        accessibilityState={{ expanded: sheetVisible }}
        testID="matchday.roundSelector"
        style={styles.roundButton}
      >
        <View style={styles.roundLabelRow}>
          <Text style={styles.roundTitle} numberOfLines={1} ellipsizeMode="tail">
            {roundLabel}
          </Text>
          <ChevronsUpDown
            size={Math.round(theme.fontSizes.sm)}
            color={theme.colors.textSecondary}
          />
        </View>
        {roundSubtitle ? (
          <Text style={styles.roundSubtitle} numberOfLines={1}>
            {roundSubtitle}
          </Text>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={md('selectRoundNext', 'Seleziona giornata successiva')}
        accessibilityState={{ disabled: !nextRound }}
        testID="matchday.nextRoundButton"
        disabled={!nextRound}
        onPress={() => nextRound && onSelectRound(nextRound)}
        style={[styles.arrowButton, !nextRound ? styles.arrowButtonDisabled : null]}
      >
        <ChevronRight
          size={arrowSize}
          color={nextRound ? theme.colors.textPrimary : theme.colors.textMuted}
        />
      </Pressable>
    </View>
  );
}
