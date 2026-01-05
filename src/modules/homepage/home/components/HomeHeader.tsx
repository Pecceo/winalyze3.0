// File: src/modules/homepage/home/components/HomeHeader.tsx
// Descrizione: Header Home con logo e accesso account.

import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { CircleUser } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, useAppTheme } from '@/core/theme';

import { useHomeTokens } from '../hooks/useHomeTokens';

const LOGO_SOURCE = require('../../../../../assets/images/winAlyze-logo.png');

export function HomeHeader() {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();
  const router = useRouter();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        accountButton: {
          alignItems: 'center',
          borderRadius: theme.radius.pill,
          height: theme.spacing['3xl'],
          justifyContent: 'center',
          width: theme.spacing['3xl'],
        },
        logo: {
          height: theme.spacing['4xl'],
          width: theme.spacing['4xl'] * 4,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: layout.pagePadding,
          paddingVertical: layout.headerGap,
        },
      }),
    [theme, layout.pagePadding, layout.headerGap],
  );

  return (
    <SafeAreaView edges={['top']}>
      <View style={styles.row}>
        <Box alignItems="flex-start">
          <Image source={LOGO_SOURCE} style={styles.logo} contentFit="contain" />
        </Box>
        <Pressable
          onPress={() => router.push('/homepage/account')}
          style={styles.accountButton}
          accessibilityRole="button"
          accessibilityLabel="Account"
        >
          <CircleUser
            size={Math.round(theme.fontSizes.lg * 1.6)}
            color={theme.colors.textPrimary}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
