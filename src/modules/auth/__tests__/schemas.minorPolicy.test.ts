import { registerSchema } from '../services/schemas';
it('allows a valid minor registration under the current APP-07 policy', () => {
  expect(registerSchema.safeParse({ email: 'minor@example.invalid', username: 'UserDemo', birthDate: '15-05-2015', countryId: 251, password: 'Password1', confirmPassword: 'Password1', legalConsentAccepted: true }).success).toBe(true);
});
