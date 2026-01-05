import { convertCoordinates } from '../utils/field';

describe('convertCoordinates', () => {
  it('clampa e converte correttamente in coordinate schermo', () => {
    const width = 300;
    const height = 180;
    const padding = 16;
    const p = convertCoordinates({ x: 25, y: 50, width, height, padding });
    expect(p.x).toBeGreaterThanOrEqual(padding);
    expect(p.x).toBeLessThanOrEqual(width - padding);
    expect(p.y).toBeGreaterThanOrEqual(padding);
    expect(p.y).toBeLessThanOrEqual(height - padding);
  });
});
