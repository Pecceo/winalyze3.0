import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { AUTH_COLORS } from '../constants/visual';

type AuthBackButtonProps = {
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

export function AuthBackButton({
  onPress,
  accessibilityLabel = 'Indietro',
  testID,
}: AuthBackButtonProps): React.JSX.Element {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={12}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      testID={testID}
    >
      <ArrowLeft color={AUTH_COLORS.text} size={23} strokeWidth={1.8} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    height: 40,
    justifyContent: 'center',
    marginLeft: -8,
    width: 40,
  },
  pressed: { opacity: 0.68 },
});
