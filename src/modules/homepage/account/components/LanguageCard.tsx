import { ChevronDown, Languages } from 'lucide-react-native';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import type { ImageStyle, ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';
import { Modal, Portal, Surface } from 'react-native-paper';

import type { Locale } from '@/core/i18n';
import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';
import { Image } from '@/shared/components/SafeImage';

import { COPY } from '../constants';
import { withAlpha } from '../utils/color';

export type LanguageOption = {
  id: number;
  locale: Locale;
  label: string;
  shortLabel: string;
};

type FlagsById = Record<number, string | null | undefined>;

type Props = {
  value: Locale;
  options: LanguageOption[];
  flags?: FlagsById;
  onChange: (value: Locale) => void;
};

type LanguageStyles = {
  flag: ImageStyle;
  flagFallback: ViewStyle;
  flagFallbackText: TextStyle;
  option: ViewStyle;
  optionActive: ViewStyle;
  optionInactive: ViewStyle;
  optionLabel: TextStyle;
  optionLabelActive: TextStyle;
};

function LanguageFlag({
  fallback,
  flags,
  id,
  styles,
}: {
  fallback: string;
  flags?: FlagsById;
  id: number;
  styles: LanguageStyles;
}) {
  const uri = flags?.[id] ?? null;
  const source = useMemo(() => (uri ? { uri } : null), [uri]);

  if (source) return <Image source={source} style={styles.flag} contentFit="cover" />;
  return (
    <View style={styles.flagFallback}>
      <Text variant="caption" style={styles.flagFallbackText}>
        {fallback}
      </Text>
    </View>
  );
}

const LanguageOptionRow = memo(function LanguageOptionRow({
  active,
  flags,
  onSelect,
  option,
  styles,
}: {
  active: boolean;
  flags?: FlagsById;
  onSelect: (locale: Locale) => void;
  option: LanguageOption;
  styles: LanguageStyles;
}) {
  const handlePress = useCallback(() => onSelect(option.locale), [onSelect, option.locale]);

  return (
    <TouchableOpacity
      style={[styles.option, active ? styles.optionActive : styles.optionInactive]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      testID={`account.language.option.${option.locale}`}
    >
      <LanguageFlag fallback={option.shortLabel} flags={flags} id={option.id} styles={styles} />
      <Text
        variant="caption"
        style={[styles.optionLabel, active ? styles.optionLabelActive : null]}
      >
        {option.label}
      </Text>
    </TouchableOpacity>
  );
});

export function LanguageCard({ value, options, flags, onChange }: Props) {
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);
  const flagSize = Math.round(theme.spacing.xl);
  const iconSize = Math.round(theme.fontSizes.md);
  const selected = options.find((opt) => opt.locale === value) ?? options[0];

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      dropdown: ViewStyle;
      dropdownLabel: TextStyle;
      dropdownPlaceholder: TextStyle;
      flag: ImageStyle;
      flagFallback: ViewStyle;
      flagFallbackText: TextStyle;
      header: ViewStyle;
      headerText: ViewStyle;
      iconChip: ViewStyle;
      modalCard: ViewStyle;
      modalList: ViewStyle;
      option: ViewStyle;
      optionActive: ViewStyle;
      optionInactive: ViewStyle;
      optionLabel: TextStyle;
      optionLabelActive: TextStyle;
      optionSpacer: ViewStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
        padding: theme.spacing.xl,
      },
      dropdown: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        marginTop: theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      },
      dropdownLabel: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontWeight: '600',
        marginLeft: theme.spacing.sm,
      },
      dropdownPlaceholder: {
        color: theme.colors.textMuted,
      },
      flag: {
        borderRadius: flagSize / 2,
        height: flagSize,
        width: flagSize,
      },
      flagFallback: {
        alignItems: 'center',
        backgroundColor: theme.colors.border,
        borderRadius: flagSize / 2,
        height: flagSize,
        justifyContent: 'center',
        width: flagSize,
      },
      flagFallbackText: {
        color: theme.colors.textSecondary,
      },
      header: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md },
      headerText: { flex: 1, minWidth: 0 },
      iconChip: {
        alignItems: 'center',
        backgroundColor: withAlpha(theme.colors.warning, 0.16),
        borderRadius: theme.radius.md,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        width: theme.spacing['3xl'],
      },
      modalCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        padding: theme.spacing.xl,
      },
      modalList: {
        marginTop: theme.spacing.md,
        maxHeight: 360,
      },
      option: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      },
      optionActive: {
        backgroundColor: theme.colors.accent,
        borderColor: theme.colors.accent,
      },
      optionInactive: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
      },
      optionLabel: {
        color: theme.colors.textPrimary,
        fontWeight: '600',
        marginLeft: theme.spacing.sm,
      },
      optionLabelActive: {
        color: theme.colors.accentContrast,
      },
      optionSpacer: {
        height: theme.spacing.sm,
      },
      subtitle: { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
      title: { color: theme.colors.textPrimary, fontWeight: '700' },
    };

    return next;
  }, [theme, flagSize]);

  const handleSelect = useCallback(
    (locale: Locale) => {
      onChange(locale);
      setOpen(false);
    },
    [onChange],
  );
  const renderOption = useCallback(
    ({ item }: ListRenderItemInfo<LanguageOption>) => (
      <LanguageOptionRow
        active={item.locale === value}
        flags={flags}
        onSelect={handleSelect}
        option={item}
        styles={styles}
      />
    ),
    [flags, handleSelect, styles, value],
  );
  const renderSeparator = useCallback(() => <View style={styles.optionSpacer} />, [styles]);

  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.header}>
        <View style={styles.iconChip}>
          <Languages size={iconSize} color={theme.colors.warning} />
        </View>
        <View style={styles.headerText}>
          <Text variant="label" style={styles.title}>
            {COPY.languageTitle}
          </Text>
          <Text variant="caption" style={styles.subtitle}>
            {COPY.languageSubtitle}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.dropdown}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={COPY.languageTitle}
        testID="account.language.open"
      >
        {selected ? (
          <LanguageFlag
            fallback={selected.shortLabel}
            flags={flags}
            id={selected.id}
            styles={styles}
          />
        ) : null}
        <Text
          variant="caption"
          style={[styles.dropdownLabel, !selected ? styles.dropdownPlaceholder : null]}
        >
          {selected?.label ?? COPY.languagePlaceholder}
        </Text>
        <ChevronDown size={18} color={theme.colors.textMuted} />
      </TouchableOpacity>

      <Portal>
        <Modal
          visible={open}
          onDismiss={() => setOpen(false)}
          contentContainerStyle={styles.modalCard}
        >
          <Text variant="label" style={styles.title}>
            {COPY.languageTitle}
          </Text>
          <FlatList
            data={options}
            ItemSeparatorComponent={renderSeparator}
            keyExtractor={(option) => option.locale}
            renderItem={renderOption}
            style={styles.modalList}
            showsVerticalScrollIndicator={false}
            testID="account.language.options"
          />
        </Modal>
      </Portal>
    </Surface>
  );
}
