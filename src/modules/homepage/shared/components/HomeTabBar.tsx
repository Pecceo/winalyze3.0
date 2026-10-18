// File: src/modules/homepage/shared/components/HomeTabBar.tsx
// Descrizione: Tab bar custom per la homepage con stile glass e Leghe al centro.

import { BlurView } from 'expo-blur';
import type { Tabs } from 'expo-router';
import { BrainCircuit, CalendarClock, Swords, Trophy, User } from 'lucide-react-native';
import React, { type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box, Text, useAppTheme } from '@/core/theme';

type IconMap = Record<string, React.ComponentType<{ color?: string; size?: number }>>;
type TabsProps = ComponentProps<typeof Tabs>;
type BottomTabBarProps = Parameters<NonNullable<TabsProps['tabBar']>>[0];

const ICONS: IconMap = {
  today: CalendarClock,
  duels: Swords,
  home: Trophy,
  winai: BrainCircuit,
  account: User,
};

const PRIMARY_ROUTE = 'home';
const VISIBLE_ROUTE_ORDER = ['today', 'duels', 'home', 'winai', 'account'] as const;

const resolveTabLabel = (
  routeName: string,
  options: BottomTabBarProps['descriptors'][string]['options'],
  isFocused: boolean,
  color: string,
) => {
  const fallbackLabel = options.title ?? routeName;

  if (typeof options.tabBarLabel === 'function') {
    return options.tabBarLabel({
      focused: isFocused,
      color,
      position: 'below-icon',
      children: fallbackLabel,
    });
  }

  return options.tabBarLabel ?? fallbackLabel;
};

export function HomeTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const iconSize = Math.round(theme.fontSizes.lg);
  const primaryIconSize = Math.round(iconSize * 1.15);
  const primarySize = Math.round(theme.spacing['4xl'] * 1.2);
  const primaryInnerSize = Math.round(primarySize - theme.spacing.sm);
  const styles = StyleSheet.create({
    bar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    blurFill: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.xl,
    },
    container: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.tabBarBorder,
      borderRadius: theme.radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      marginHorizontal: theme.spacing.lg,
      overflow: 'hidden',
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      ...theme.shadows.soft,
    },
    label: {
      color: theme.colors.textMuted,
    },
    labelActive: {
      color: theme.colors.accent,
    },
    labelInactive: {
      color: theme.colors.textMuted,
    },
    overlayFill: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.tabBarBg,
      borderRadius: theme.radius.xl,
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
  });
  const wrapperPaddingStyle = {
    paddingBottom: Math.max(insets.bottom, theme.spacing.sm),
  };
  const visibleRoutes = VISIBLE_ROUTE_ORDER.map((name) =>
    state.routes.find((route) => route.name === name),
  ).filter((route): route is NonNullable<(typeof state.routes)[number]> => Boolean(route));
  const focusedKey = state.routes[state.index]?.key;

  return (
    <View style={[styles.wrapper, wrapperPaddingStyle]} pointerEvents="box-none">
      <View style={styles.container}>
        <BlurView
          intensity={55}
          tint={theme.mode === 'dark' ? 'dark' : 'light'}
          style={styles.blurFill}
        />
        <View style={styles.overlayFill} pointerEvents="none" />
        <View style={styles.bar}>
          {visibleRoutes.map((route) => {
            const { options } = descriptors[route.key];
            const isFocused = focusedKey === route.key;
            const Icon = ICONS[route.name] ?? Trophy;
            const isPrimary = route.name === PRIMARY_ROUTE;
            const primaryIconColor = isFocused ? theme.colors.textPrimary : theme.colors.textMuted;
            const labelColor = isFocused ? theme.colors.accent : theme.colors.textMuted;
            const label = resolveTabLabel(route.name, options, isFocused, labelColor);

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
                onLongPress={onLongPress}
                onPress={onPress}
                style={[styles.tabButton, isPrimary && styles.primaryTab]}
              >
                <Box alignItems="center" gap="xs">
                  {isPrimary ? (
                    <View style={styles.primaryBadge}>
                      <View style={styles.primaryOuter}>
                        <View style={styles.primaryInner}>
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
                  {typeof label === 'string' || typeof label === 'number' ? (
                    <Text
                      variant="tabLabel"
                      style={[styles.label, isFocused ? styles.labelActive : styles.labelInactive]}
                    >
                      {label}
                    </Text>
                  ) : (
                    label
                  )}
                </Box>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
