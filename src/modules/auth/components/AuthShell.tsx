// File: src/modules/auth/components/AuthShell.tsx
// Descrizione: Layout base con brand e background per le screen Auth.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants/copy';

type AuthShellProps = {
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function AuthShell({ children, footer }: AuthShellProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[theme.colors.appBackgroundBase, theme.colors.surfaceAlt, theme.colors.surface]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.brandRow}>
          <View style={styles.logoWrap}>
            <Image
              source={require('../../../../assets/images/winAlyze-logo.png')}
              style={styles.logo}
              contentFit="contain"
            />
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
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.colors.appBackgroundBase,
    },
    safe: {
      flex: 1,
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: theme.spacing.lg,
      marginBottom: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    brandText: {
      flex: 1,
    },
    tagline: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
    },
    logoWrap: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    logo: {
      width: 40,
      height: 40,
    },
    glowTop: {
      position: 'absolute',
      top: -120,
      right: -80,
      width: 220,
      height: 220,
      borderRadius: 120,
      backgroundColor: theme.colors.glow,
      opacity: 0.7,
    },
    glowBottom: {
      position: 'absolute',
      bottom: -120,
      left: -60,
      width: 200,
      height: 200,
      borderRadius: 120,
      backgroundColor: theme.colors.appGlowAlt,
      opacity: 0.18,
    },
    footer: {
      marginTop: theme.spacing.lg,
    },
  });
