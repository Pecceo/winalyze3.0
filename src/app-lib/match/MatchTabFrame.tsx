import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { MatchTabScrollContext } from '@/shared/hooks/useMatchTabScroll';

import { useMatchContext } from './MatchContext';
const TINT_ALPHA = 1;
const TINT_HEIGHT = 200;

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

function MatchScrollBoundary({ children, tabKey }: { children: React.ReactNode; tabKey: string }) {
  const match = useMatchContext();
  const focused = useRef(false);
  const offsets = match?.scrollOffsets;
  const report = match?.reportTabScroll;
  const bridge = useMemo(
    () => ({
      read: (surface: string) => offsets?.current.get(`${tabKey}:${surface}`) ?? 0,
      write: (surface: string, offset: number) => {
        if (!focused.current) return;
        offsets?.current.set(`${tabKey}:${surface}`, offset);
        offsets?.current.set(`${tabKey}:last`, offset);
        report?.(offset);
      },
    }),
    [offsets, tabKey, report],
  );
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      report?.(offsets?.current.get(`${tabKey}:last`) ?? 0, true);
      return () => {
        focused.current = false;
      };
    }, [offsets, report, tabKey]),
  );
  return <MatchTabScrollContext.Provider value={bridge}>{children}</MatchTabScrollContext.Provider>;
}

export function MatchTabFrame({
  children,
  tabKey,
}: {
  children: React.ReactNode;
  tabKey?: string;
}) {
  const theme = useAppTheme();
  const tintColor = useMemo(
    () => withAlpha(theme.colors.matchBrand ?? theme.colors.info, TINT_ALPHA),
    [theme],
  );
  const styles = useMemo(
    () => ({
      content: { flex: 1, zIndex: 1 },
      root: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        position: 'relative' as const,
      },
      tintOverlay: {
        height: TINT_HEIGHT,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
    }),
    [theme],
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[tintColor, theme.colors.transparent]}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        start={{ x: 0.5, y: 0 }}
        style={styles.tintOverlay}
      />
      <View style={styles.content}>
        {tabKey ? <MatchScrollBoundary tabKey={tabKey}>{children}</MatchScrollBoundary> : children}
      </View>
    </View>
  );
}
