import {
  getPasswordRequirementState,
  loginPasswordSchema,
  newPasswordSchema,
} from '../passwordPolicy';

describe('passwordPolicy', () => {
  it.each([
    ['Abc1234', false],
    ['abcdefgh', false],
    ['ABCDEFG1', false],
    ['Abcdefgh', false],
    ['Abcdefg1', true],
    ['Abcdefg1!', true],
  ])('validates new password %p', (value, expected) => {
    expect(newPasswordSchema.safeParse(value).success).toBe(expected);
  });

  it('reports the four approved requirements independently', () => {
    expect(getPasswordRequirementState('Abcdefg1')).toEqual({
      minLength: true,
      uppercase: true,
      lowercase: true,
      number: true,
    });
    expect(getPasswordRequirementState('abc')).toEqual({
      minLength: false,
      uppercase: false,
      lowercase: true,
      number: false,
    });
  });

  it('lets legacy users attempt login without applying the new-password policy', () => {
    expect(loginPasswordSchema.safeParse('old').success).toBe(true);
    expect(loginPasswordSchema.safeParse('').success).toBe(false);
  });
});
