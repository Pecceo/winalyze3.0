// File: src/modules/match/upcoming/analysis/components/LineInput.tsx
// Descrizione: Input con pulsanti +/- per modificare la "linea" della statistica.
// Responsabilità: Fornire un controllo di input coerente con incrementi/decrementi.
// Utilizzo: Nella modalità U/O per impostare la soglia della linea.

import { Minus, Plus } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { IconButton, TextInput } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

export function LineInput({
  value,
  onChange,
  onAdjust,
  placeholder = '0.5',
}: {
  value: string;
  onChange: (t: string) => void;
  onAdjust: (inc: boolean) => void;
  placeholder?: string;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.row}>
      <IconButton
        icon={({ size, color }) => <Minus size={size} color={color} />}
        iconColor={theme.colors.white}
        size={20}
        onPress={() => onAdjust(false)}
        accessibilityLabel="Decrementa"
        testID="line-adjust-decrement"
        style={[styles.btn, styles.btnNegative]}
      />
      <TextInput
        mode="outlined"
        style={styles.input}
        contentStyle={styles.inputContent}
        outlineColor={theme.colors.accent}
        activeOutlineColor={theme.colors.accent}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel="Linea"
        testID="line-input"
      />
      <IconButton
        icon={({ size, color }) => <Plus size={size} color={color} />}
        iconColor={theme.colors.white}
        size={20}
        onPress={() => onAdjust(true)}
        accessibilityLabel="Incrementa"
        testID="line-adjust-increment"
        style={[styles.btn, styles.btnPositive]}
      />
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    btn: {
      borderRadius: theme.radius.md,
      marginHorizontal: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    btnNegative: { backgroundColor: theme.colors.danger },
    btnPositive: { backgroundColor: theme.colors.success },
    input: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      minWidth: 80,
    },
    inputContent: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
      textAlign: 'center',
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: theme.spacing.lg,
    },
  });
