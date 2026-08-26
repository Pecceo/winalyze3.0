// File: src/modules/match/upcoming/analysis/components/StatTypeChips.tsx
// Descrizione: Lista di chip selezionabili per scegliere il tipo di statistica.
// Responsabilità: Selezione del tipo di statistica con stile attivo.
// Utilizzo: Toolbar del filtro nella PreMatch Analysis.

import React, { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_CORNERS_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_OFFSIDES_ICON,
  COMPARE_RED_CARDS_ICON,
  COMPARE_SAVES_ICON,
  COMPARE_SHOTS_ON_TARGET_ICON,
  COMPARE_TACKLES_ICON,
  COMPARE_TOTAL_SHOTS_ICON,
  COMPARE_YELLOW_CARDS_ICON,
} from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import { ta } from '../i18n/register';
import type { StatType } from '../types';

export function StatTypeChips({
  value,
  options,
  onChange,
}: {
  value: StatType;
  options: StatType[];
  onChange: (v: StatType) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const storySize = Math.round(theme.spacing['6xl']);
  const storyImageSize = Math.round(storySize * 0.9);
  const storyImageStyle = { height: storyImageSize, width: storyImageSize } as const;
  const iconMap: Record<StatType, number> = {
    'Tiri Totali': COMPARE_TOTAL_SHOTS_ICON,
    'Tiri In Porta': COMPARE_SHOTS_ON_TARGET_ICON,
    Falli: COMPARE_FOULS_ICON,
    Contrasti: COMPARE_TACKLES_ICON,
    Fuorigioco: COMPARE_OFFSIDES_ICON,
    "Calci d'Angolo": COMPARE_CORNERS_ICON,
    'Cartellini Gialli': COMPARE_YELLOW_CARDS_ICON,
    'Cartellini Rossi': COMPARE_RED_CARDS_ICON,
    Parate: COMPARE_SAVES_ICON,
    'Possesso Palla': COMPARE_BALL_POSSESSION_ICON,
  };
  const labels: Record<StatType, string> = useMemo(
    () => ({
      'Tiri Totali': ta('stats.tiriTotali', 'Tiri Totali'),
      'Tiri In Porta': ta('stats.tiriInPorta', 'Tiri In Porta'),
      Falli: ta('stats.falli', 'Falli'),
      Contrasti: ta('stats.contrasti', 'Contrasti'),
      Fuorigioco: ta('stats.fuorigioco', 'Fuorigioco'),
      "Calci d'Angolo": ta('stats.corner', "Calci d'Angolo"),
      'Cartellini Gialli': ta('stats.gialli', 'Cartellini Gialli'),
      'Cartellini Rossi': ta('stats.rossi', 'Cartellini Rossi'),
      Parate: ta('stats.parate', 'Parate'),
      'Possesso Palla': ta('stats.possesso', 'Possesso Palla'),
    }),
    [],
  );
  const getLabel = (s: StatType) => labels[s] ?? s;
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesContent}
        style={styles.storiesRow}
      >
        {options.map((s) => {
          const selected = value === s;
          return (
            <Pressable
              key={s}
              onPress={() => onChange(s)}
              accessibilityRole="button"
              accessibilityLabel={`${ta('uiTitles.stats', 'Statistiche')}: ${getLabel(s)}`}
              accessibilityState={{ selected }}
              testID={`stat-type-${s}`}
              style={({ pressed }) => [
                styles.storyButton,
                selected && styles.storyButtonActive,
                pressed && styles.storyButtonPressed,
              ]}
            >
              <View style={styles.storyInner}>
                <Image
                  source={iconMap[s]}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={0}
                  style={storyImageStyle}
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.selectedWrap}>
        <Text style={styles.selectedLabel}>{getLabel(value)}</Text>
        <View style={styles.selectedUnderline} />
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    selectedLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      letterSpacing: 1.2,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    selectedUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      width: '35%',
    },
    selectedWrap: {
      alignItems: 'center',
      gap: theme.spacing.xs,
      justifyContent: 'center',
      marginTop: theme.spacing.sm,
    },
    storiesContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    storiesRow: { marginBottom: theme.spacing.sm },
    storyButton: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: theme.spacing['6xl'] / 2,
      borderWidth: 2,
      height: theme.spacing['6xl'],
      justifyContent: 'center',
      width: theme.spacing['6xl'],
    },
    storyButtonActive: { borderColor: theme.colors.accent },
    storyButtonPressed: { opacity: 0.8 },
    storyInner: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: (theme.spacing['6xl'] - 8) / 2,
      height: theme.spacing['6xl'] - 8,
      justifyContent: 'center',
      width: theme.spacing['6xl'] - 8,
    },
  }) as const;
