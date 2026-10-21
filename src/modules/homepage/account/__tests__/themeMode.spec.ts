import { parseStoredThemeMode, resolveThemeMode } from '@/core/theme';

describe('APP-07 theme mode contract', () => {
  it('keeps existing explicit preferences during migration', () => {
    expect(parseStoredThemeMode('dark')).toBe('dark');
    expect(parseStoredThemeMode('light')).toBe('light');
    expect(parseStoredThemeMode('system')).toBe('system');
    expect(parseStoredThemeMode('legacy-value')).toBeNull();
  });

  it('resolves system mode from the current device scheme', () => {
    expect(resolveThemeMode('system', 'light')).toBe('light');
    expect(resolveThemeMode('system', 'dark')).toBe('dark');
    expect(resolveThemeMode('system', 'unspecified')).toBe('dark');
    expect(resolveThemeMode('light', 'dark')).toBe('light');
  });
});
