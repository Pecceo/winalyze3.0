// File: src/modules/auth/components/AuthShell.tsx
// Descrizione: Layout base con brand e background per le screen Auth.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/core/theme';
import { WINALYZE_LOGO } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import { COPY } from '../constants/copy';
import { AUTH_COLORS } from '../constants/visual';

const AUTH_REGISTRATION_BACKGROUND = require('../../../../assets/images/WinAlyze_APP01_Asset_Grafici_v1/sfondo_auth_registrazione_v1.webp');
const AUTH_BACKGROUND = require('../../../../assets/images/WinAlyze_APP01_Asset_Grafici_v1/sfondo_auth_stadio_v1.webp');

const ABSOLUTE_FILL = {
  bottom: 0,
  left: 0,
  position: 'absolute',
  right: 0,
  top: 0,
} as const;

type AuthShellProps = {
  children: React.ReactNode;
  footer?: React.ReactNode;
  testID?: string;
  variant?: 'default' | 'registration';
};

export function AuthShell({
  children,
  footer,
  testID,
  variant = 'default',
}: AuthShellProps): React.JSX.Element {
  return (
    <View style={styles.root} testID={testID}>
      <Image
        source={variant === 'registration' ? AUTH_REGISTRATION_BACKGROUND : AUTH_BACKGROUND}
        style={ABSOLUTE_FILL}
        contentFit="cover"
        transition={0}
      />
      <LinearGradient
        colors={['rgba(1,8,10,0.12)', 'rgba(4,12,15,0.62)', AUTH_COLORS.background]}
        locations={[0, 0.48, 1]}
        style={ABSOLUTE_FILL}
      />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.brand} accessibilityLabel={`${COPY.brand}. ${COPY.tagline}`}>
          <Image source={WINALYZE_LOGO} style={styles.logo} contentFit="contain" />
          <Text variant="caption" style={styles.tagline}>
            {COPY.tagline}
          </Text>
        </View>
        <View style={styles.body}>{children}</View>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  brand: { alignItems: 'center', marginBottom: 18, marginTop: 12 },
  footer: { marginTop: 14 },
  logo: { height: 43, width: 156 },
  root: { backgroundColor: AUTH_COLORS.background, flex: 1 },
  safe: { flex: 1, paddingBottom: 14, paddingHorizontal: 22 },
  tagline: { color: AUTH_COLORS.textSecondary, marginTop: -3 },
});
