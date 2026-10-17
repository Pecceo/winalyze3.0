import { z } from 'zod';

export type PasswordRequirementState = {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
};

export const getPasswordRequirementState = (value: string): PasswordRequirementState => ({
  minLength: value.length >= 8,
  uppercase: /[A-Z]/.test(value),
  lowercase: /[a-z]/.test(value),
  number: /[0-9]/.test(value),
});

export const isValidNewPassword = (value: string): boolean =>
  Object.values(getPasswordRequirementState(value)).every(Boolean);

export const newPasswordSchema = z.string().refine(isValidNewPassword, {
  message: 'invalid_password',
});

// Existing credentials may predate the current creation policy. Login only requires a value.
export const loginPasswordSchema = z.string().min(1, 'password_required');
