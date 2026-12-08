import { betterAuth } from 'better-auth';
import { Pool } from 'pg';
import { EMAIL_PASSWORD_POLICY } from './email-password-auth.ts';

const databaseUrl = process.env.DATABASE_URL;
export const pool = new Pool({
  connectionString: databaseUrl || 'postgres://localhost/luxora',
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: databaseUrl ? { rejectUnauthorized: true } : undefined,
});

const authBaseUrl = process.env.BETTER_AUTH_URL || (process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : 'http://localhost:3000');

export const auth = betterAuth({
  appName: 'LUXORA',
  baseURL: authBaseUrl,
  secret: process.env.BETTER_AUTH_SECRET || 'luxora-development-only-secret-change-before-production-32-chars',
  database: pool,
  trustedOrigins: [
    authBaseUrl,
    'http://localhost:5173',
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: EMAIL_PASSWORD_POLICY.minPasswordLength,
    maxPasswordLength: EMAIL_PASSWORD_POLICY.maxPasswordLength,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: { type: 'string', required: false, defaultValue: 'user', input: false, returned: true },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
});
