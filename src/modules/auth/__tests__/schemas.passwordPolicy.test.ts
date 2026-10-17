import { loginSchema, passwordSchema, registerSchema, resetSchema } from '../services/schemas';

const validRegistration = {
  email: 'user@example.com',
  username: 'User123',
  birthDate: '01-02-1990',
  countryId: 1,
  password: 'Password1',
  confirmPassword: 'Password1',
  legalConsentAccepted: true,
};

describe('auth password schemas', () => {
  it('applies the approved policy to every new password', () => {
    expect(passwordSchema.safeParse('Password1').success).toBe(true);
    expect(passwordSchema.safeParse('password1').success).toBe(false);
    expect(registerSchema.safeParse({ ...validRegistration, password: 'password1', confirmPassword: 'password1' }).success).toBe(false);
    expect(resetSchema.safeParse({ password: 'PASSWORD1', confirmPassword: 'PASSWORD1' }).success).toBe(false);
  });

  it('does not apply the new-password policy to login', () => {
    expect(loginSchema.safeParse({ email: 'user@example.com', password: 'old' }).success).toBe(true);
  });
});
