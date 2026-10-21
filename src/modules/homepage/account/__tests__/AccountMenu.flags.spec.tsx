// File: src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx
import { useAccountMenuItems } from '../components/AccountMenu';
import type { AccountMenuItem } from '../types';

describe('useAccountMenuItems sensitive feature boundary', () => {
  it('never exposes the non-functional backup-code prototype', () => {
    const result = useAccountMenuItems({
      onEmail: jest.fn(),
      onPassword: jest.fn(),
      onDelete: jest.fn(),
    });
    expect(result.map((item: AccountMenuItem) => String(item.id))).not.toContain('backup-codes');
    expect(result.some((i: AccountMenuItem) => i.id === 'delete-account')).toBe(true);
  });
});
