export const EMAIL_PASSWORD_POLICY = {
  minPasswordLength: 8,
  maxPasswordLength: 128,
} as const;

export function validateEmailPassword(email: string, password: string): {
  email: string;
  error: string | null;
} {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { email: normalizedEmail, error: 'Enter a valid email address.' };
  }
  if (password.length < EMAIL_PASSWORD_POLICY.minPasswordLength) {
    return { email: normalizedEmail, error: 'Password must be at least 8 characters.' };
  }
  if (password.length > EMAIL_PASSWORD_POLICY.maxPasswordLength) {
    return { email: normalizedEmail, error: 'Password must be no more than 128 characters.' };
  }
  return { email: normalizedEmail, error: null };
}
