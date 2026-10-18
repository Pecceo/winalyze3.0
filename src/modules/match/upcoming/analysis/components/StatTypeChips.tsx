// File: src/modules/match/upcoming/analysis/components/StatTypeChips.tsx
// Descrizione: Lista di chip selezionabili per scegliere il tipo di statistica.
// Responsabilità: Selezione del tipo di statistica con stile attivo.
// Utilizzo: Toolbar del filtro nella PreMatch Analysis.

import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ImageStyle, ListRenderItemInfo } from 'react-native';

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

const ICON_MAP: Record<StatType, number> = {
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

type Styles = ReturnType<typeof createStyles>;

const StatTypeChip = memo(function StatTypeChip({
  imageStyle,
  label,
  onChange,
  option,
  selected,
  styles,
}: {
  imageStyle: ImageStyle;
  label: string;
  onChange: (value: StatType) => void;
  option: StatType;
  selected: boolean;
  styles: Styles;
}) {
  const handlePress = useCallback(() => onChange(option), [onChange, option]);

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${ta('uiTitles.stats', 'Statistiche')}: ${label}`}
      accessibilityState={{ selected }}
      testID={`stat-type-${option}`}
      style={({ pressed }) => [
        styles.storyButton,
        selected && styles.storyButtonActive,
        pressed && styles.storyButtonPressed,
      ]}
    >
      <View style={styles.storyInner}>
        <Image
          source={ICON_MAP[option]}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
          style={imageStyle}
        />
      </View>
    </Pressable>
  );
});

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
  const storyImageStyle = useMemo(
    () => ({ height: storyImageSize, width: storyImageSize }),
    [storyImageSize],
  );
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
  const renderStatType = useCallback(
    ({ item }: ListRenderItemInfo<StatType>) => (
      <StatTypeChip
        imageStyle={storyImageStyle}
        label={labels[item] ?? item}
        onChange={onChange}
        option={item}
        selected={value === item}
        styles={styles}
      />
    ),
    [labels, onChange, storyImageStyle, styles, value],
  );
  return (
    <View>
      <FlatList
        data={options}
        horizontal
        keyExtractor={(option) => option}
        renderItem={renderStatType}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesContent}
        style={styles.storiesRow}
      />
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
