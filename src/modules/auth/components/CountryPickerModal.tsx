// File: src/modules/auth/components/CountryPickerModal.tsx
// Descrizione: Modal di selezione nazionalita per registrazione.

import { Check, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';

import { t, useLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { COPY } from '../constants/copy';
import type { Country } from '../services/countries';
import { sortCountriesForPicker } from '../utils/countryPicker';

const BACKDROP_COLOR = 'rgba(0,0,0,0.6)';

type CountryPickerModalProps = {
  visible: boolean;
  countries: Country[];
  preferredCountryCode?: string | null;
  selectedId?: number | null;
  onSelect: (country: Country) => void;
  onClose: () => void;
};

export function CountryPickerModal({
  visible,
  countries,
  preferredCountryCode,
  selectedId,
  onSelect,
  onClose,
}: CountryPickerModalProps): React.JSX.Element {
  useLocale();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return sortCountriesForPicker(countries, {
      preferredCountryCode,
      query,
      selectedId,
    });
  }, [countries, preferredCountryCode, query, selectedId]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="auth.register.countryModal">
          <View style={styles.header}>
            <Text variant="label" style={styles.headerTitle}>
              {COPY.fieldCountry}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              testID="auth.register.countryModal.close"
              style={styles.closeBtn}
            >
              <X size={18} color={theme.colors.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.searchWrap}>
            <TextInput
              style={styles.searchInput}
              placeholder={COPY.countrySearch}
              placeholderTextColor={theme.colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              testID="auth.register.countryModal.searchInput"
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="always"
            renderItem={({ item }) => {
              const isSelected = item.id === selectedId;
              return (
                <Pressable
                  onPress={() => onSelect(item)}
                  testID={`auth.register.countryOption.${item.id}`}
                  style={({ pressed }) => [
                    styles.row,
                    isSelected && styles.rowSelected,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.flagWrap}>
                    {item.flagImage ? (
                      <Image
                        source={{ uri: item.flagImage }}
                        style={styles.flag}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.flagFallback}>
                        <Text variant="caption" style={styles.flagFallbackText}>
                          {item.name.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text variant="body" style={styles.countryName}>
                    {item.name}
                  </Text>
                  {isSelected ? <Check size={18} color={theme.colors.accent} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty} testID="auth.register.countryModal.empty">
                <Text variant="bodyMuted">{COPY.countryEmpty}</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    backdrop: {
      backgroundColor: BACKDROP_COLOR,
      flex: 1,
      justifyContent: 'flex-end',
    },
    closeBtn: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 16,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    countryName: {
      flex: 1,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: theme.spacing.lg,
    },
    flag: {
      height: '100%',
      width: '100%',
    },
    flagFallback: {
      alignItems: 'center',
      height: '100%',
      justifyContent: 'center',
      width: '100%',
    },
    flagFallbackText: {
      color: theme.colors.textSecondary,
    },
    flagWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: 16,
      height: 32,
      justifyContent: 'center',
      marginRight: theme.spacing.md,
      overflow: 'hidden',
      width: 32,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
    },
    headerTitle: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    list: {
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
    },
    row: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    rowSelected: {
      backgroundColor: theme.colors.accentSoft,
    },
    searchInput: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      color: theme.colors.textPrimary,
      height: 48,
      paddingHorizontal: theme.spacing.md,
    },
    searchWrap: {
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.lg,
      borderTopRightRadius: theme.radius.lg,
      maxHeight: '86%',
      paddingBottom: theme.spacing.xl,
    },
  }) as const;
