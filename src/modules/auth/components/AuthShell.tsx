// File: src/modules/auth/components/AuthShell.tsx
// Descrizione: Layout base con brand e background per le screen Auth.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { WINALYZE_LOGO } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import { COPY } from '../constants/copy';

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
};

export function AuthShell({ children, footer, testID }: AuthShellProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.root} testID={testID}>
      <LinearGradient
        colors={[theme.colors.appBackgroundBase, theme.colors.surfaceAlt, theme.colors.surface]}
        locations={[0, 0.5, 1]}
        style={ABSOLUTE_FILL}
      />
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.brandRow}>
          <View style={styles.logoWrap}>
            <Image source={WINALYZE_LOGO} style={styles.logo} contentFit="contain" />
          </View>
          <View style={styles.brandText}>
            <Text variant="sectionTitle">{COPY.brand}</Text>
            <Text variant="caption" style={styles.tagline}>
              {COPY.tagline}
            </Text>
          </View>
        </View>
        {children}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </SafeAreaView>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    brandRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.xl,
      marginTop: theme.spacing.lg,
    },
    brandText: {
      flex: 1,
    },
    footer: {
      marginTop: theme.spacing.lg,
    },
    glowBottom: {
      backgroundColor: theme.colors.appGlowAlt,
      borderRadius: 120,
      bottom: -120,
      height: 200,
      left: -60,
      opacity: 0.18,
      position: 'absolute',
      width: 200,
    },
    glowTop: {
      backgroundColor: theme.colors.glow,
      borderRadius: 120,
      height: 220,
      opacity: 0.7,
      position: 'absolute',
      right: -80,
      top: -120,
      width: 220,
    },
    logo: {
      height: 40,
      width: 40,
    },
    logoWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: 16,
      borderWidth: 1,
      height: 56,
      justifyContent: 'center',
      width: 56,
    },
    root: {
      backgroundColor: theme.colors.appBackgroundBase,
      flex: 1,
    },
    safe: {
      flex: 1,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
    },
    tagline: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
    },
  }) as const;
