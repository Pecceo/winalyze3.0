import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Modal, Pressable, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  CLASSIC_MARKETS_PICKER_IMAGE,
  STATISTICS_MARKETS_PICKER_IMAGE,
} from '@/shared/assets/images';
import type { MarketFamily } from '@/shared/markets/types';

const BACKDROP_COLOR = 'rgba(0, 0, 0, 0.72)';

type OptionCard = {
  id: MarketFamily;
  image: number;
  title: string;
  subtitle: string;
};

export type MarketFamilyPickerModalProps = {
  visible: boolean;
  onSelect: (value: MarketFamily) => void;
};

export function MarketFamilyPickerModal({
  visible,
  onSelect,
}: MarketFamilyPickerModalProps): React.JSX.Element {
  const theme = useAppTheme();
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      translateY.setValue(-80);
      opacity.setValue(0);
      return;
    }

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 16,
        stiffness: 140,
        mass: 0.95,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY, visible]);

  const options: OptionCard[] = [
    {
      id: 'classic',
      image: CLASSIC_MARKETS_PICKER_IMAGE,
      title: t('match.prematch.marketPicker.classic.title', 'Mercati classici'),
      subtitle: t(
        'match.prematch.marketPicker.classic.subtitle',
        '1X2, Doppia Chance, DNB, BTTS, U/O, Combo',
      ),
    },
    {
      id: 'statistics',
      image: STATISTICS_MARKETS_PICKER_IMAGE,
      title: t('match.prematch.marketPicker.statistics.title', 'Mercati statistici'),
      subtitle: t(
        'match.prematch.marketPicker.statistics.subtitle',
        'Falli, tiri, fuorigioco, corner, possesso e altre metriche',
      ),
    },
  ];

  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          backgroundColor: BACKDROP_COLOR,
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.xl,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.xl,
          borderWidth: 1,
          maxHeight: '88%',
          maxWidth: 540,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          width: '100%',
        },
        header: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.xl,
          marginBottom: theme.spacing.sm,
          textAlign: 'center',
        },
        image: {
          borderRadius: theme.radius.lg,
          height: 142,
          width: '100%',
        },
        option: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          marginBottom: theme.spacing.md,
          overflow: 'hidden',
          padding: theme.spacing.sm,
        },
        optionPressed: { opacity: 0.86 },
        optionSubtitle: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
          marginTop: theme.spacing.xs,
          textAlign: 'center',
        },
        optionTitle: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
      }) as const,
    [theme],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View style={styles.backdrop} pointerEvents="box-none">
        <Animated.View style={[styles.card, { opacity, transform: [{ translateY }] }]}>
          <Text style={styles.header}>
            {t('match.prematch.marketPicker.title', 'Scegli i mercati da visualizzare')}
          </Text>

          {options.map((option) => (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              accessibilityRole="button"
              accessibilityLabel={option.title}
              testID={`market-picker-option-${option.id}`}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
            >
              <Image source={option.image} style={styles.image} contentFit="contain" />
              <Text style={styles.optionTitle}>{option.title}</Text>
              <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}
