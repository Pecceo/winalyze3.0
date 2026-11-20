// File: src/modules/leagues/matchday/screens/MatchdayToolbar.tsx
// Descrizione: Controlli di navigazione e selezione del turno della matchday.

import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { md } from '../i18n/register';

type ToolbarStyles = {
  arrowButton: ViewStyle;
  arrowButtonDisabled: ViewStyle;
  container: ViewStyle;
  roundButton: ViewStyle;
  roundButtonInner: ViewStyle;
  roundLabelRow: ViewStyle;
  roundSubtitle: TextStyle;
  roundTitle: TextStyle;
  selectorColumn: ViewStyle;
};

type MatchdayToolbarProps = {
  nextRound?: string;
  onOpenRoundSelector: () => void;
  onSelectRound: (round: string) => void;
  prevRound?: string;
  roundLabel: string;
  roundLoading: boolean;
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
  roundLoading,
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
      <View style={styles.selectorColumn}>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenRoundSelector}
          accessibilityLabel={md('selectRound', 'Seleziona giornata')}
          accessibilityHint={md('selectRoundHint', 'Apri la griglia per scegliere la giornata')}
          accessibilityState={{ expanded: sheetVisible }}
          testID="matchday.roundSelector"
          style={styles.roundButton}
        >
          <LinearGradient
            colors={['#172B3C', '#0D1A2A', '#112635']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.roundButtonInner}
          >
            <View style={styles.roundLabelRow}>
              {roundLoading ? (
                <ActivityIndicator color="#69E6C6" size="small" testID="matchday.roundLoading" />
              ) : (
                <Text style={styles.roundTitle} numberOfLines={1} ellipsizeMode="tail">
                  {roundLabel}
                </Text>
              )}
              <ChevronDown
                size={Math.round(theme.fontSizes.md)}
                color="#69E6C6"
              />
            </View>
          </LinearGradient>
        </Pressable>
        {roundSubtitle ? (
          <Text style={styles.roundSubtitle} numberOfLines={1}>
            {roundSubtitle}
          </Text>
        ) : null}
      </View>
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
