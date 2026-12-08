import { betterAuth } from 'better-auth';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
export const pool = new Pool({
  connectionString: databaseUrl || 'postgres://localhost/luxora',
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: databaseUrl ? { rejectUnauthorized: true } : undefined,
});

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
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
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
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

export const isGoogleAuthConfigured = googleConfigured;
