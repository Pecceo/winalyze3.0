import { colors, shadows, spacing } from '../constants/ui';

describe('player/synopsis ui constants', () => {
  it('exports expected tokens', () => {
    expect(colors.accent).toBe('#00FF88');
    expect(colors.danger).toBe('#ef4444');
    expect(spacing.lg).toBe(16);
    expect(shadows.base.elevation).toBe(3);
  });
});
