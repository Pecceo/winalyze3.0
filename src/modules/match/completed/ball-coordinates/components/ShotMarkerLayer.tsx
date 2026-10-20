import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Line, Svg } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import type { EdgeDirection, Point } from '../utils/field';
import { clamp } from '../utils/field';
import {
  resolveShotOutcome,
  resolveShotRadius,
  translateShotOutcome,
  withAlpha,
} from '../utils/shots';

import { ShotDot } from './ShotDot';

export type ShotMarkerPlacement = {
  shot: BallCoordinateShot;
  point: Point;
  outside?: EdgeDirection[];
};

export type ShotMarkerCluster = {
  id: string;
  markers: ShotMarkerPlacement[];
  origin: Point;
};

const MAX_RADIAL_MARKERS = 8;
const CLUSTER_COLLISION_PADDING = 2;
const CLUSTER_BADGE_SIZE = 16;
const CLUSTER_BADGE_MARGIN = 4;

function clusterOrigin(markers: ShotMarkerPlacement[]): Point {
  return markers.reduce(
    (acc, item) => ({
      x: acc.x + item.point.x / markers.length,
      y: acc.y + item.point.y / markers.length,
    }),
    { x: 0, y: 0 },
  );
}

function markerDistance(a: ShotMarkerPlacement, b: ShotMarkerPlacement): number {
  return Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y);
}

function canMergeClusters(
  first: ShotMarkerPlacement[],
  second: ShotMarkerPlacement[],
  collisionPadding: number,
): boolean {
  return first.every((source) =>
    second.every(
      (candidate) =>
        markerDistance(source, candidate) <=
        resolveShotRadius(source.shot.xg) + resolveShotRadius(candidate.shot.xg) + collisionPadding,
    ),
  );
}

function clusterId(markers: ShotMarkerPlacement[]): string {
  return markers
    .map((item) => String(item.shot.id))
    .sort()
    .join(':');
}

export function clusterShotMarkers(
  markers: ShotMarkerPlacement[],
  collisionPadding = CLUSTER_COLLISION_PADDING,
): ShotMarkerCluster[] {
  const groups = markers.map((marker) => [marker]);

  // Complete-link clustering: a merge is allowed only when every marker in
  // one group collides directly with every marker in the other. This prevents
  // long transitive chains from collapsing a visibly wide area into one badge.
  while (true) {
    let best: { first: number; second: number; distance: number; key: string } | null = null;

    for (let first = 0; first < groups.length; first += 1) {
      const firstGroup = groups[first];
      if (!firstGroup) continue;
      for (let second = first + 1; second < groups.length; second += 1) {
        const secondGroup = groups[second];
        if (!secondGroup || !canMergeClusters(firstGroup, secondGroup, collisionPadding)) continue;
        const firstOrigin = clusterOrigin(firstGroup);
        const secondOrigin = clusterOrigin(secondGroup);
        const distance = Math.hypot(firstOrigin.x - secondOrigin.x, firstOrigin.y - secondOrigin.y);
        const key = `${clusterId(firstGroup)}:${clusterId(secondGroup)}`;
        if (
          !best ||
          distance < best.distance ||
          (distance === best.distance && key.localeCompare(best.key) < 0)
        ) {
          best = { first, second, distance, key };
        }
      }
    }

    if (!best) break;
    const firstGroup = groups[best.first];
    const secondGroup = groups[best.second];
    if (!firstGroup || !secondGroup) break;
    groups[best.first] = [...firstGroup, ...secondGroup];
    groups.splice(best.second, 1);
  }

  return groups.map((grouped) => ({
    id: clusterId(grouped),
    markers: grouped,
    origin: clusterOrigin(grouped),
  }));
}

export function resolveClusterBadgePosition(origin: Point, width: number, height: number): Point {
  return {
    x: clamp(
      origin.x + 5,
      CLUSTER_BADGE_MARGIN,
      Math.max(CLUSTER_BADGE_MARGIN, width - CLUSTER_BADGE_SIZE - CLUSTER_BADGE_MARGIN),
    ),
    y: clamp(
      origin.y - 18,
      CLUSTER_BADGE_MARGIN,
      Math.max(CLUSTER_BADGE_MARGIN, height - CLUSTER_BADGE_SIZE - CLUSTER_BADGE_MARGIN),
    ),
  };
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => mounted && setReduced(value))
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

function radialTargets(cluster: ShotMarkerCluster, width: number, height: number): Point[] {
  const count = cluster.markers.length;
  const distance = clamp(34 + count * 5, 42, 64);
  const edge = 24;
  return cluster.markers.map((_, index) => {
    const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count;
    return {
      x: clamp(cluster.origin.x + Math.cos(angle) * distance, edge, width - edge),
      y: clamp(cluster.origin.y + Math.sin(angle) * distance, edge, height - edge),
    };
  });
}

export function ShotMarkerLayer({
  width,
  height,
  markers,
  onSelect,
  resetKey,
  detailsVisible,
}: {
  width: number;
  height: number;
  markers: ShotMarkerPlacement[];
  onSelect: (shot: BallCoordinateShot) => void;
  resetKey: string;
  detailsVisible: boolean;
}) {
  const theme = useAppTheme();
  const reduceMotion = useReducedMotion();
  const clusters = useMemo(() => clusterShotMarkers(markers), [markers]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const markerRefs = useRef(new Map<string, View>());
  const lastFocusKey = useRef<string | null>(null);
  const lastNativeTarget = useRef<{ focus: () => void } | null>(null);
  const wasDetailsVisible = useRef(false);
  const expanded = clusters.find((cluster) => cluster.id === expandedId) ?? null;
  const targets = expanded ? radialTargets(expanded, width, height) : [];
  const useListFallback = Boolean(expanded && expanded.markers.length > MAX_RADIAL_MARKERS);

  useEffect(() => {
    setExpandedId(null);
    progress.setValue(0);
  }, [progress, resetKey]);

  useEffect(() => {
    if (wasDetailsVisible.current && !detailsVisible && lastFocusKey.current) {
      const focusKey = lastFocusKey.current;
      setTimeout(() => {
        const directTarget = lastNativeTarget.current;
        const currentMarker = markerRefs.current.get(focusKey);
        try {
          directTarget?.focus();
        } catch {
          // Il trigger puo essere stato rimontato dopo la chiusura della raggiera.
        }
        if (currentMarker && currentMarker !== directTarget) currentMarker.focus();
      }, 50);
    }
    wasDetailsVisible.current = detailsVisible;
  }, [detailsVisible]);

  useEffect(() => {
    if (!expanded) return;
    progress.setValue(reduceMotion ? 1 : 0);
    if (!reduceMotion) {
      Animated.spring(progress, {
        damping: 18,
        mass: 0.7,
        stiffness: 210,
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [expanded, progress, reduceMotion]);

  const collapse = () => {
    setExpandedId(null);
    progress.setValue(0);
  };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {expanded && !useListFallback ? (
        <Pressable
          accessibilityLabel={bc('a11y.collapseCluster', 'Chiudi i tiri separati')}
          accessibilityRole="button"
          onPress={collapse}
          style={StyleSheet.absoluteFill}
          testID="shot-cluster-dismiss"
        />
      ) : null}

      {expanded ? (
        <Svg height={height} pointerEvents="none" style={StyleSheet.absoluteFill} width={width}>
          {targets.map((target, index) => (
            <Line
              key={`connector-${String(expanded.markers[index]?.shot.id ?? index)}`}
              x1={expanded.origin.x}
              y1={expanded.origin.y}
              x2={target.x}
              y2={target.y}
              stroke={withAlpha(theme.colors.accent, 0.55)}
              strokeWidth={1.5}
            />
          ))}
        </Svg>
      ) : null}

      {clusters.map((cluster) => {
        if (expanded && expanded.id !== cluster.id) return null;
        if (!expanded && cluster.markers.length === 1) {
          const marker = cluster.markers[0];
          if (!marker) return null;
          return (
            <ShotDot
              ref={(node) => {
                if (node) markerRefs.current.set(cluster.id, node);
                else markerRefs.current.delete(cluster.id);
              }}
              key={cluster.id}
              shot={marker.shot}
              cx={marker.point.x}
              cy={marker.point.y}
              outside={marker.outside ?? []}
              onSelect={(shot, target) => {
                lastFocusKey.current = cluster.id;
                lastNativeTarget.current = target ?? null;
                onSelect(shot);
              }}
            />
          );
        }

        if (!expanded) {
          const marker = cluster.markers[0];
          if (!marker) return null;
          const badgePosition = resolveClusterBadgePosition(cluster.origin, width, height);
          const label = bc('a11y.cluster', '{n} tiri sovrapposti. Tocca per separarli.').replace(
            '{n}',
            String(cluster.markers.length),
          );
          return (
            <View key={cluster.id} pointerEvents="box-none">
              <ShotDot
                ref={(node) => {
                  if (node) markerRefs.current.set(cluster.id, node);
                  else markerRefs.current.delete(cluster.id);
                }}
                accessibilityLabel={label}
                shot={marker.shot}
                cx={cluster.origin.x}
                cy={cluster.origin.y}
                outside={marker.outside ?? []}
                onSelect={(_, target) => {
                  lastFocusKey.current = cluster.id;
                  lastNativeTarget.current = target ?? null;
                  setExpandedId(cluster.id);
                }}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.badge,
                  {
                    backgroundColor: theme.colors.accent,
                    borderColor: theme.colors.background,
                    left: badgePosition.x,
                    top: badgePosition.y,
                  },
                ]}
                testID={`shot-cluster-badge-${cluster.markers.length}`}
              >
                <Text style={[styles.badgeText, { color: theme.colors.accentContrast }]}>
                  {cluster.markers.length}
                </Text>
              </View>
            </View>
          );
        }

        if (useListFallback) return null;

        return cluster.markers.map((marker, index) => {
          const target = targets[index] ?? cluster.origin;
          const translateX = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, target.x - cluster.origin.x],
          });
          const translateY = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, target.y - cluster.origin.y],
          });
          return (
            <Animated.View
              key={String(marker.shot.id)}
              style={[
                styles.expandedMarker,
                {
                  left: cluster.origin.x - 20,
                  top: cluster.origin.y - 20,
                  transform: [{ translateX }, { translateY }],
                },
              ]}
            >
              <ShotDot
                positioned={false}
                shot={marker.shot}
                outside={marker.outside ?? []}
                onSelect={(shot) => {
                  lastFocusKey.current = cluster.id;
                  collapse();
                  onSelect(shot);
                }}
              />
            </Animated.View>
          );
        });
      })}

      {expanded && useListFallback ? (
        <View
          accessibilityViewIsModal
          style={[
            styles.fallback,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.borderStrong,
            },
          ]}
          testID="shot-cluster-list"
        >
          <View style={styles.fallbackHeader}>
            <Text style={[styles.fallbackTitle, { color: theme.colors.textPrimary }]}>
              {bc('a11y.clusterListTitle', '{n} tiri nella stessa area').replace(
                '{n}',
                String(expanded.markers.length),
              )}
            </Text>
            <Pressable
              accessibilityLabel={bc('a11y.collapseCluster', 'Chiudi i tiri separati')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={collapse}
            >
              <Text style={[styles.fallbackClose, { color: theme.colors.textMuted }]}>×</Text>
            </Pressable>
          </View>
          <ScrollView bounces={false}>
            {expanded.markers.map((marker) => {
              const player =
                marker.shot.player?.display_name ?? bc('unknown', 'Dato non disponibile');
              const outcome = translateShotOutcome(resolveShotOutcome(marker.shot));
              const label = `${String(marker.shot.time ?? '—')}′ · ${player} · ${outcome}`;
              return (
                <Pressable
                  accessibilityLabel={label}
                  accessibilityRole="button"
                  key={String(marker.shot.id)}
                  onPress={() => {
                    lastFocusKey.current = expanded.id;
                    collapse();
                    onSelect(marker.shot);
                  }}
                  style={[styles.fallbackRow, { borderBottomColor: theme.colors.border }]}
                >
                  <Text style={[styles.fallbackRowText, { color: theme.colors.textPrimary }]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderRadius: CLUSTER_BADGE_SIZE / 2,
    borderWidth: 1.5,
    height: CLUSTER_BADGE_SIZE,
    justifyContent: 'center',
    minWidth: CLUSTER_BADGE_SIZE,
    paddingHorizontal: 2,
    position: 'absolute',
    zIndex: 6,
  },
  badgeText: { fontSize: 8, fontWeight: '800', lineHeight: 9 },
  expandedMarker: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    position: 'absolute',
    width: 40,
    zIndex: 8,
  },
  fallback: {
    borderRadius: 12,
    borderWidth: 1,
    bottom: 16,
    left: 16,
    padding: 12,
    position: 'absolute',
    right: 16,
    top: 16,
    zIndex: 10,
  },
  fallbackClose: { fontSize: 22, fontWeight: '700', lineHeight: 24 },
  fallbackHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fallbackRow: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10 },
  fallbackRowText: { fontSize: 13, fontWeight: '600' },
  fallbackTitle: { flex: 1, fontSize: 14, fontWeight: '800' },
});
