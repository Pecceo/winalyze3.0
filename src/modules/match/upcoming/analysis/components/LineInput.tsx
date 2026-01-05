// File: src/modules/match/upcoming/analysis/components/LineInput.tsx
// Descrizione: Input con pulsanti +/- per modificare la "linea" della statistica.
// Responsabilità: Fornire un controllo di input coerente con incrementi/decrementi.
// Utilizzo: Nella modalità U/O per impostare la soglia della linea.

import { Minus, Plus } from 'lucide-react-native';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { IconButton, TextInput } from 'react-native-paper';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

const INPUT_BORDER = '#3b82f6';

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
  return (
    <View style={styles.row}>
      <IconButton
        icon={({ size, color }) => <Minus size={size} color={color} />}
        iconColor="white"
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
        outlineColor={INPUT_BORDER}
        activeOutlineColor={INPUT_BORDER}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={UI_COLORS.neutral}
        accessibilityLabel="Linea"
        testID="line-input"
      />
      <IconButton
        icon={({ size, color }) => <Plus size={size} color={color} />}
        iconColor="white"
        size={20}
        onPress={() => onAdjust(true)}
        accessibilityLabel="Incrementa"
        testID="line-adjust-increment"
        style={[styles.btn, styles.btnPositive]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 8, marginHorizontal: 12, padding: 12 },
  btnNegative: { backgroundColor: UI_COLORS.negative },
  btnPositive: { backgroundColor: UI_COLORS.positive },
  input: {
    backgroundColor: UI_COLORS.bg,
    borderRadius: 8,
    minWidth: 80,
  },
  inputContent: {
    color: UI_COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
});
