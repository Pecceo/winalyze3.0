// Minimal ambient types for d3-contour to satisfy TS7016 in tests/typecheck
// Scoped locally to src only.
declare module 'd3-contour' {
  export interface ContourMultiPolygon {
    type: 'MultiPolygon';
    value: number;
    coordinates: number[][][][]; // MultiPolygon: polygons -> rings -> points -> [x,y]
  }

  export function contours(): {
    size: (s: [number, number]) => ReturnType<typeof contours>;
    thresholds: (t: number[] | number) => ReturnType<typeof contours>;
    (values: ArrayLike<number>): ContourMultiPolygon[];
  };
}
