// File: src/modules/auth/components/CountryPickerModal.tsx
// Descrizione: Modal di selezione nazionalita per registrazione.

import { Image } from 'expo-image';
import { Check, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants/copy';
import type { Country } from '../services/countries';

type CountryPickerModalProps = {
  visible: boolean;
  countries: Country[];
  selectedId?: number | null;
  onSelect: (country: Country) => void;
  onClose: () => void;
};

export function CountryPickerModal({
  visible,
  countries,
  selectedId,
  onSelect,
  onClose,
}: CountryPickerModalProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return countries;
    const q = query.trim().toLowerCase();
    return countries.filter((country) => country.name.toLowerCase().includes(q));
  }, [countries, query]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text variant="label" style={styles.headerTitle}>
              {COPY.fieldCountry}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Chiudi"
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
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSelected = item.id === selectedId;
              return (
                <Pressable
                  onPress={() => onSelect(item)}
                  style={({ pressed }) => [
                    styles.row,
                    isSelected && styles.rowSelected,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.flagWrap}>
                    {item.flagImage ? (
                      <Image source={{ uri: item.flagImage }} style={styles.flag} contentFit="cover" />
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
              <View style={styles.empty}>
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
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.lg,
      borderTopRightRadius: theme.radius.lg,
      paddingBottom: theme.spacing.xl,
      maxHeight: '86%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
    },
    headerTitle: {
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceAlt,
    },
    searchWrap: {
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    searchInput: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      color: theme.colors.textPrimary,
      paddingHorizontal: theme.spacing.md,
      height: 48,
    },
    list: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
      gap: theme.spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.md,
    },
    rowSelected: {
      backgroundColor: theme.colors.accentSoft,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    flagWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      overflow: 'hidden',
      marginRight: theme.spacing.md,
      backgroundColor: theme.colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flag: {
      width: '100%',
      height: '100%',
    },
    flagFallback: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    flagFallbackText: {
      color: theme.colors.textSecondary,
    },
    countryName: {
      flex: 1,
    },
    empty: {
      paddingVertical: theme.spacing.lg,
      alignItems: 'center',
    },
  });
