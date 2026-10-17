import { Check } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { getPasswordRequirementState } from '@/core/auth/passwordPolicy';
import { Text } from '@/core/theme';

import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';

type PasswordRequirementsProps = { password: string; compact?: boolean };

export function PasswordRequirements({
  password,
  compact = false,
}: PasswordRequirementsProps): React.JSX.Element {
  const state = getPasswordRequirementState(password);
  const requirements = [
    [COPY.passwordMinLength, state.minLength],
    [COPY.passwordUppercase, state.uppercase],
    [COPY.passwordLowercase, state.lowercase],
    [COPY.passwordNumber, state.number],
  ] as const;

  return (
    <View accessibilityRole="list" style={[styles.list, compact && styles.listCompact]}>
      {requirements.map(([label, met]) => (
        <View key={label} style={styles.row}>
          <View style={[styles.marker, met && styles.markerMet]}>
            {met ? <Check color={AUTH_COLORS.black} size={10} strokeWidth={3} /> : null}
          </View>
          <Text variant="caption" style={[styles.label, met && styles.labelMet]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: AUTH_COLORS.textSecondary },
  labelMet: { color: AUTH_COLORS.accentBright },
  list: { gap: 8 },
  listCompact: { gap: 6 },
  marker: {
    alignItems: 'center',
    borderColor: AUTH_COLORS.textMuted,
    borderRadius: 7,
    borderWidth: 1,
    height: 14,
    justifyContent: 'center',
    width: 14,
  },
  markerMet: { backgroundColor: AUTH_COLORS.accentBright, borderColor: AUTH_COLORS.accentBright },
  row: { alignItems: 'center', flexDirection: 'row', gap: 10 },
});
