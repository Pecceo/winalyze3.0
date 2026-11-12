import { useRouter } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewProps, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';

type Props = {
  children: React.ReactNode;
  title: string;
  testID: string;
  keyboardAware?: boolean;
  scrollProps?: ScrollViewProps;
  onHome?: () => void;
  showNavigation?: boolean;
};

export function AccountPageScaffold({
  children,
  keyboardAware = false,
  scrollProps,
  testID,
  title,
  onHome,
  showNavigation = true,
}: Props): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const content = (
    <ScrollView
      {...scrollProps}
      contentContainerStyle={[styles.content, scrollProps?.contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      testID={`${testID}.scroll`}
    >
      {children}
    </ScrollView>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea} testID={testID}>
      <View style={styles.header}>
        {showNavigation ? (
          <TouchableRipple
            onPress={() =>
              router.canGoBack?.()
                ? router.back()
                : onHome
                  ? onHome()
                  : router.replace('/homepage/home')
            }
            accessibilityRole="button"
            accessibilityLabel={COPY.back}
            style={styles.iconButton}
            testID={`${testID}.back`}
          >
            <ArrowLeft size={24} color={theme.colors.textPrimary} />
          </TouchableRipple>
        ) : null}
        <Text variant="label" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {showNavigation ? (
          <TouchableRipple
            onPress={onHome ?? (() => router.replace('/homepage/home'))}
            accessibilityRole="button"
            accessibilityLabel={COPY.home}
            style={styles.iconButton}
            testID={`${testID}.home`}
          >
            <Home size={22} color={theme.colors.textPrimary} />
          </TouchableRipple>
        ) : null}
      </View>
      {keyboardAware ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
          style={styles.flex}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  content: ViewStyle;
  flex: ViewStyle;
  header: ViewStyle;
  iconButton: ViewStyle;
  safeArea: ViewStyle;
  title: TextStyle;
} {
  return {
    content: {
      flexGrow: 1,
      paddingBottom: theme.spacing['4xl'] + theme.spacing.xl * 4,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xl,
    },
    flex: { flex: 1 },
    header: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      justifyContent: 'space-between',
      minHeight: 56,
      paddingHorizontal: theme.spacing.md,
    },
    iconButton: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    safeArea: { backgroundColor: theme.colors.background, flex: 1 },
    title: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.lg,
      fontWeight: '700',
      textAlign: 'center',
    },
  };
}
