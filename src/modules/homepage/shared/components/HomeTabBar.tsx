// File: src/modules/homepage/shared/components/HomeTabBar.tsx
// Descrizione: Tab bar custom per la homepage con stile glass e Leghe al centro.

import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { BrainCircuit, CalendarClock, Swords, Trophy, Wallet } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box, Text, useAppTheme } from '@/core/theme';

type IconMap = Record<string, React.ComponentType<{ color?: string; size?: number }>>;

const ICONS: IconMap = {
  today: CalendarClock,
  duels: Swords,
  home: Trophy,
  winai: BrainCircuit,
  price: Wallet,
};

const PRIMARY_ROUTE = 'home';

export function HomeTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const iconSize = Math.round(theme.fontSizes.lg);
  const primaryIconSize = Math.round(iconSize * 1.15);
  const primarySize = Math.round(theme.spacing['4xl'] * 1.2);
  const primaryInnerSize = Math.round(primarySize - theme.spacing.sm);

  const themedStyles = useMemo(
    () =>
      StyleSheet.create({
        bar: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        container: {
          borderColor: theme.colors.tabBarBorder,
          borderRadius: theme.radius.xl,
          borderWidth: StyleSheet.hairlineWidth,
          marginHorizontal: theme.spacing.lg,
          overflow: 'hidden',
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
        },
        label: {
          color: theme.colors.textMuted,
        },
        primaryBadge: {
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: -theme.spacing.xs,
        },
        primaryInner: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: primaryInnerSize / 2,
          height: primaryInnerSize,
          justifyContent: 'center',
          width: primaryInnerSize,
        },
        primaryOuter: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.borderStrong,
          borderRadius: primarySize / 2,
          borderWidth: StyleSheet.hairlineWidth,
          height: primarySize,
          justifyContent: 'center',
          width: primarySize,
          ...theme.shadows.soft,
        },
        primaryTab: {
          flex: 1.2,
        },
        tabButton: {
          flex: 1,
          paddingVertical: theme.spacing.xs,
        },
        wrapper: {
          bottom: 0,
          left: 0,
          position: 'absolute',
          right: 0,
          zIndex: 10,
        },
      }),
    [theme, primaryInnerSize, primarySize],
  );

  const routeOrder = ['today', 'duels', 'home', 'winai', 'price'] as const;
  const visibleRoutes = routeOrder
    .map((name) => state.routes.find((route) => route.name === name))
    .filter((route): route is NonNullable<typeof route> => !!route)
    .filter((route) => descriptors[route.key]?.options?.href !== null);
  const focusedKey = state.routes[state.index]?.key;

  return (
    <View
      style={[themedStyles.wrapper, { paddingBottom: Math.max(insets.bottom, theme.spacing.sm) }]}
      pointerEvents="box-none"
    >
      <View
        style={[themedStyles.container, { backgroundColor: 'transparent', ...theme.shadows.soft }]}
      >
        <BlurView
          intensity={55}
          tint={theme.mode === 'dark' ? 'dark' : 'light'}
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: theme.radius.xl, backgroundColor: 'transparent' },
          ]}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.tabBarBg, borderRadius: theme.radius.xl },
          ]}
          pointerEvents="none"
        />
        <View style={themedStyles.bar}>
          {visibleRoutes.map((route) => {
            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                  ? options.title
                  : route.name;
            const isFocused = focusedKey === route.key;
            const Icon = ICONS[route.name] ?? Trophy;
            const isPrimary = route.name === PRIMARY_ROUTE;
            const labelColor = isFocused ? theme.colors.accent : theme.colors.textMuted;
            const primaryIconColor = isFocused ? theme.colors.textPrimary : theme.colors.textMuted;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({ type: 'tabLongPress', target: route.key });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={[themedStyles.tabButton, isPrimary && themedStyles.primaryTab]}
              >
                <Box alignItems="center" gap="xs">
                  {isPrimary ? (
                    <View style={themedStyles.primaryBadge}>
                      <View style={themedStyles.primaryOuter}>
                        <View style={themedStyles.primaryInner}>
                          <Icon size={primaryIconSize} color={primaryIconColor} />
                        </View>
                      </View>
                    </View>
                  ) : (
                    <Icon
                      size={iconSize}
                      color={isFocused ? theme.colors.accent : theme.colors.textMuted}
                    />
                  )}
                  <Text variant="tabLabel" style={[themedStyles.label, { color: labelColor }]}>
                    {label}
                  </Text>
                </Box>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
