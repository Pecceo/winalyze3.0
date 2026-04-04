// File: src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx
import { useAccountMenuItems } from '../components/AccountMenu';
import type { AccountMenuItem } from '../types';

jest.mock('@/core/flags', () => ({
  getFlag: jest.fn((key: string, fallback?: unknown) => fallback ?? true),
}));

describe('useAccountMenuItems feature flag', () => {
  it('includes backup-codes when flag enabled', () => {
    const result = useAccountMenuItems({
      onEmail: jest.fn(),
      onPassword: jest.fn(),
      onBackup: jest.fn(),
      onDelete: jest.fn(),
    });
    expect(result.some((i: AccountMenuItem) => i.id === 'backup-codes')).toBe(true);
    expect(result.some((i: AccountMenuItem) => i.id === 'delete-account')).toBe(true);
  });

  it('excludes backup-codes when flag disabled', () => {
    const { getFlag } = jest.requireMock('@/core/flags') as { getFlag: jest.Mock };
    getFlag.mockImplementationOnce(() => false);
    const result = useAccountMenuItems({
      onEmail: jest.fn(),
      onPassword: jest.fn(),
      onBackup: jest.fn(),
      onDelete: jest.fn(),
    });
    expect(result.some((i: AccountMenuItem) => i.id === 'backup-codes')).toBe(false);
    expect(result.some((i: AccountMenuItem) => i.id === 'delete-account')).toBe(true);
  });
});
