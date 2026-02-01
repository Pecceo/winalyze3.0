// File: src/modules/match/upcoming/analysis/components/LineInput.tsx
// Descrizione: Input con pulsanti +/- per modificare la "linea" della statistica.
// Responsabilità: Fornire un controllo di input coerente con incrementi/decrementi.
// Utilizzo: Nella modalità U/O per impostare la soglia della linea.

import { Minus, Plus } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
import { normalizeLineInput } from '../utils/input';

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
  const displayValue = value;
  const selection = displayValue
    ? { start: displayValue.length, end: displayValue.length }
    : undefined;
  const handleChange = (text: string) => {
    onChange(normalizeLineInput(text));
  };
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onAdjust(false)}
        accessibilityLabel={ta('labels.decrementa', 'Decrementa')}
        accessibilityRole="button"
        testID="line-adjust-decrement"
        style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
      >
        <Minus size={18} color={theme.colors.danger} />
      </Pressable>
      <TextInput
        style={styles.input}
        value={displayValue}
        selection={selection}
        onChangeText={handleChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={ta('labels.linea', 'Linea')}
        testID="line-input"
      />
      <Pressable
        onPress={() => onAdjust(true)}
        accessibilityLabel={ta('labels.incrementa', 'Incrementa')}
        accessibilityRole="button"
        testID="line-adjust-increment"
        style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
      >
        <Plus size={18} color={theme.colors.success} />
      </Pressable>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    card: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: Math.max(theme.spacing.xs, 6),
      width: '80%',
    },
    iconButton: {
      alignItems: 'center',
      height: theme.spacing.xl,
      justifyContent: 'center',
      width: theme.spacing.xl,
    },
    iconButtonPressed: { opacity: 0.7 },
    input: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 0,
      textAlign: 'center',
    },
  }) as const;
