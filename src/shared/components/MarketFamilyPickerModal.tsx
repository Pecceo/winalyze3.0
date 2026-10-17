import { BarChart3, ChevronRight, Target } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Modal, Pressable, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import type { MarketFamily } from '@/shared/markets/types';

const BACKDROP_COLOR = 'rgba(0, 0, 0, 0.72)';

type IconComponent = typeof Target;

type OptionCard = {
  id: MarketFamily;
  Icon: IconComponent;
  accent: string;
  title: string;
  subtitle: string;
  chips: string[];
};

export type MarketFamilyPickerModalProps = {
  visible: boolean;
  onSelect: (value: MarketFamily) => void;
  presentation?: 'detailed' | 'compact';
};

function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#')) return hex;
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : cleaned;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const toChips = (subtitle: string): string[] =>
  subtitle
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .slice(0, 6);

export function MarketFamilyPickerModal({
  visible,
  onSelect,
  presentation = 'detailed',
}: MarketFamilyPickerModalProps): React.JSX.Element {
  const theme = useAppTheme();
  const isCompact = presentation === 'compact';
  const translateYRef = useRef<Animated.Value | null>(null);
  const opacityRef = useRef<Animated.Value | null>(null);
  if (translateYRef.current === null) {
    translateYRef.current = new Animated.Value(-80);
  }
  if (opacityRef.current === null) {
    opacityRef.current = new Animated.Value(0);
  }
  const translateY = translateYRef.current;
  const opacity = opacityRef.current;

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
      Icon: Target,
      accent: theme.colors.accent,
      title: t('match.prematch.marketPicker.classic.title', 'Mercati classici'),
      subtitle: t(
        'match.prematch.marketPicker.classic.subtitle',
        '1X2, Doppia Chance, DNB, BTTS, U/O, Combo',
      ),
      chips: toChips(
        t(
          'match.prematch.marketPicker.classic.subtitle',
          '1X2, Doppia Chance, DNB, BTTS, U/O, Combo',
        ),
      ),
    },
    {
      id: 'statistics',
      Icon: BarChart3,
      accent: theme.colors.info,
      title: t('match.prematch.marketPicker.statistics.title', 'Mercati statistici'),
      subtitle: t(
        'match.prematch.marketPicker.statistics.subtitle',
        'Falli, tiri, fuorigioco, corner, possesso e altre metriche',
      ),
      chips: toChips(
        t(
          'match.prematch.marketPicker.statistics.subtitle',
          'Falli, tiri, fuorigioco, corner, possesso e altre metriche',
        ),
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
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.xl,
          borderWidth: 1,
          maxWidth: 480,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          width: '100%',
        },
        chip: {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs / 1.5,
        },
        chipText: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
        },
        chipsRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.xs,
          marginTop: theme.spacing.md,
        },
        emblem: {
          alignItems: 'center',
          borderRadius: theme.radius.md,
          height: 48,
          justifyContent: 'center',
          width: 48,
        },
        header: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.xl,
          textAlign: 'center',
        },
        headerCompact: { marginBottom: theme.spacing.lg },
        headerHint: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
          marginBottom: theme.spacing.lg,
          marginTop: theme.spacing.xs,
          textAlign: 'center',
        },
        option: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          marginBottom: theme.spacing.md,
          padding: theme.spacing.md,
        },
        optionCompact: { paddingVertical: theme.spacing.lg },
        optionBody: { flex: 1, minWidth: 0 },
        optionHeaderRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        optionPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
        optionRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.md,
        },
        optionSubtitle: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.medium,
          fontSize: theme.fontSizes.xs,
          marginTop: 2,
        },
        optionTitle: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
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
          <Text style={[styles.header, isCompact && styles.headerCompact]}>
            {t('match.prematch.marketPicker.title', 'Scegli i mercati da visualizzare')}
          </Text>
          {!isCompact ? (
            <Text style={styles.headerHint}>
              {t(
                'match.prematch.marketPicker.description',
                'La scelta si applica alle tab Compare e Analysis per questa sessione.',
              )}
            </Text>
          ) : null}

          {options.map((option) => {
            const { Icon } = option;
            const emblemStyle = { backgroundColor: withAlpha(option.accent, 0.16) } as const;
            return (
              <Pressable
                key={option.id}
                onPress={() => onSelect(option.id)}
                accessibilityRole="button"
                accessibilityLabel={option.title}
                accessibilityState={{ selected: false }}
                testID={`market-picker-option-${option.id}`}
                style={({ pressed }) => [
                  styles.option,
                  { borderColor: withAlpha(option.accent, 0.4) },
                  isCompact && styles.optionCompact,
                  pressed && styles.optionPressed,
                ]}
              >
                <View style={styles.optionRow}>
                  <View style={[styles.emblem, emblemStyle]}>
                    <Icon size={26} color={option.accent} />
                  </View>
                  <View style={styles.optionBody}>
                    <View style={styles.optionHeaderRow}>
                      <Text style={styles.optionTitle}>{option.title}</Text>
                      <ChevronRight size={20} color={theme.colors.textMuted} />
                    </View>
                    {!isCompact ? (
                      <Text style={styles.optionSubtitle} numberOfLines={2}>
                        {option.subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {option.chips.length > 0 ? (
                  <View style={styles.chipsRow}>
                    {option.chips.map((chip) => (
                      <View key={chip} style={styles.chip}>
                        <Text style={styles.chipText}>{chip}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
    </Modal>
  );
}
