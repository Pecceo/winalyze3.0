import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
} from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { td } from './i18n/register';

type SeasonOption = { key: string; label: string };
type Layout = { width: number; x: number };

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, red, green, blue] = match;
  return `rgba(${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}, ${alpha})`;
};

export function TeamHeaderSeasonStrip({
  canSelectCompetition,
  effectiveSeasonKey,
  options,
  onSelect,
  textPrimary,
}: {
  canSelectCompetition: boolean;
  effectiveSeasonKey: string | null;
  options: SeasonOption[];
  onSelect: (key: string) => void;
  textPrimary: string;
}) {
  const theme = useAppTheme();
  const listRef = useRef<FlatList<SeasonOption>>(null);
  const layoutsRef = useRef<Record<string, Layout>>({});
  const [stripWidth, setStripWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [, setHasCentered] = useState(false);
  const seasonOptionMinWidth = 74;
  const sidePadding =
    stripWidth > 0
      ? Math.max(theme.spacing.sm, Math.round((stripWidth - seasonOptionMinWidth) / 2))
      : theme.spacing.sm;
  const styles = StyleSheet.create({
    content: { alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: sidePadding },
    item: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.1),
      borderColor: withAlpha(textPrimary, 0.16),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 30,
      justifyContent: 'center',
      minWidth: seasonOptionMinWidth,
      paddingHorizontal: theme.spacing.md,
    },
    itemActive: {
      backgroundColor: withAlpha(textPrimary, 0.32),
      borderColor: withAlpha(textPrimary, 0.74),
    },
    itemDisabled: { opacity: 0.56 },
    strip: { marginBottom: theme.spacing.md, minHeight: 30 },
    text: { color: textPrimary, fontSize: theme.fontSizes.xs },
    textActive: { fontFamily: theme.fonts.semibold },
  });
  const centerSelected = useCallback(
    (animated: boolean) => {
      if (!effectiveSeasonKey || stripWidth <= 0 || contentWidth <= 0) return false;
      const layout = layoutsRef.current[effectiveSeasonKey];
      if (!layout) return false;
      const offset = Math.min(
        Math.max(0, contentWidth - stripWidth),
        Math.max(0, layout.x + layout.width / 2 - stripWidth / 2),
      );
      listRef.current?.scrollToOffset({ animated, offset });
      return true;
    },
    [contentWidth, effectiveSeasonKey, stripWidth],
  );
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setHasCentered((current) => centerSelected(current) || current),
    );
    return () => cancelAnimationFrame(frame);
  }, [centerSelected, layoutVersion]);
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<SeasonOption>) => {
      const selected = effectiveSeasonKey === item.key;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={`${td('header.season', 'Stagione')} ${item.label}`}
          disabled={!canSelectCompetition}
          onLayout={(event: LayoutChangeEvent) => {
            const { width, x } = event.nativeEvent.layout;
            layoutsRef.current[item.key] = { width, x };
            setLayoutVersion((value) => value + 1);
          }}
          onPress={() => onSelect(item.key)}
          style={[
            styles.item,
            selected ? styles.itemActive : null,
            !canSelectCompetition ? styles.itemDisabled : null,
          ]}
        >
          <Text numberOfLines={1} style={[styles.text, selected ? styles.textActive : null]}>
            {item.label}
          </Text>
        </Pressable>
      );
    },
    [canSelectCompetition, effectiveSeasonKey, onSelect, styles],
  );
  return (
    <FlatList
      ref={listRef}
      horizontal
      contentContainerStyle={styles.content}
      data={options}
      keyExtractor={(item) => item.key}
      onContentSizeChange={(width) => setContentWidth(width)}
      onLayout={(event) => setStripWidth(event.nativeEvent.layout.width)}
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
    />
  );
}
