import {
  clusterShotMarkers,
  resolveClusterBadgePosition,
  type ShotMarkerPlacement,
} from '../components/ShotMarkerLayer';
import type { BallCoordinateShot } from '../types';
import { projectToGoalMarker } from '../utils/field';

const marker = (id: string, x: number, y: number, xg = 0.1): ShotMarkerPlacement => ({
  shot: { id, fixture_id: '1', team_id: '1', xg } as BallCoordinateShot,
  point: { x, y },
});

const realGoalMarker = (id: string, gy: number, gz: number, xg: number): ShotMarkerPlacement => ({
  shot: { id, fixture_id: '1', team_id: '1', xg } as BallCoordinateShot,
  point: projectToGoalMarker({ gy, gz, width: 330, height: 248 }).point,
});

describe('clusterShotMarkers', () => {
  test('lascia separati marker distanti e raggruppa collisioni in pixel', () => {
    const clusters = clusterShotMarkers([
      marker('a', 20, 20),
      marker('b', 28, 22),
      marker('c', 160, 160),
    ]);
    expect(clusters).toHaveLength(2);
    expect(clusters.map((cluster) => cluster.markers.length).sort()).toEqual([1, 2]);
  });

  test('non propaga una collisione lungo una catena visivamente larga', () => {
    const markers = [marker('a', 40, 40), marker('b', 53, 40), marker('c', 66, 40)];
    const snapshot = JSON.parse(JSON.stringify(markers));
    const clusters = clusterShotMarkers(markers);
    expect(clusters).toHaveLength(2);
    expect(clusters.map((cluster) => cluster.markers.length).sort()).toEqual([1, 2]);
    expect(markers).toEqual(snapshot);
  });

  test('divide il gruppo reale da sette tiri in cluster locali', () => {
    const markers = [
      realGoalMarker('119255', 47.4, 23.4, 0.0594),
      realGoalMarker('119267', 47.9, 19, 0.0641),
      realGoalMarker('119281', 47.6, 19, 0.1682),
      realGoalMarker('119272', 48.6, 19, 0.0909),
      realGoalMarker('119280', 48, 17.1, 0.1197),
      realGoalMarker('119266', 49.3, 19, 0.0253),
      realGoalMarker('119273', 48.8, 19, 0.0537),
    ];

    const clusters = clusterShotMarkers(markers);
    expect(clusters.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...clusters.map((cluster) => cluster.markers.length))).toBeLessThanOrEqual(3);
  });

  test('mantiene il badge completamente dentro il canvas', () => {
    expect(resolveClusterBadgePosition({ x: 10, y: 4 }, 330, 248)).toEqual({ x: 15, y: 4 });
    expect(resolveClusterBadgePosition({ x: 326, y: 246 }, 330, 248)).toEqual({
      x: 310,
      y: 228,
    });
  });
});
