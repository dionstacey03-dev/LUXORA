import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEmailPassword, EMAIL_PASSWORD_POLICY, EMAIL_PASSWORD_AUTH_OPTIONS } from '../src/lib/email-password-auth.ts';

test('accepts a normalized valid email and an in-policy password', () => {
  assert.deepEqual(validateEmailPassword(' Guest@Example.com ', 'SupperPass123'), {
    email: 'guest@example.com',
    error: null,
  });
});

test('rejects malformed email addresses', () => {
  assert.equal(validateEmailPassword('not-an-email', 'SupperPass123').error, 'Enter a valid email address.');
});

test('enforces the minimum password length', () => {
  assert.equal(validateEmailPassword('guest@example.com', 'short').error, 'Password must be at least 8 characters.');
});

test('enforces the maximum password length', () => {
  assert.equal(validateEmailPassword('guest@example.com', 'x'.repeat(129)).error, 'Password must be no more than 128 characters.');
});

test('shares the same password bounds with Better Auth', () => {
  assert.deepEqual(EMAIL_PASSWORD_POLICY, { minPasswordLength: 8, maxPasswordLength: 128 });
});

test('enables Better Auth email/password registration and automatic sign-in', () => {
  assert.deepEqual(EMAIL_PASSWORD_AUTH_OPTIONS, {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  });
});
