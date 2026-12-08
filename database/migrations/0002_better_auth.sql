-- Better Auth PostgreSQL core schema for LUXORA.
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "image" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "role" text NOT NULL DEFAULT 'user'
);
CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session"("userId");
CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("providerId","accountId")
);
CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account"("userId");
CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification"("identifier");

ALTER TABLE luxora_user_profiles
  ADD CONSTRAINT luxora_user_profiles_user_fk FOREIGN KEY (user_id) REFERENCES "user"("id") ON DELETE CASCADE;
ALTER TABLE luxora_orders
  ADD CONSTRAINT luxora_orders_user_fk FOREIGN KEY (user_id) REFERENCES "user"("id") ON DELETE CASCADE;
ALTER TABLE luxora_reservations
  ADD CONSTRAINT luxora_reservations_user_fk FOREIGN KEY (user_id) REFERENCES "user"("id") ON DELETE CASCADE;
ALTER TABLE luxora_feedback
  ADD CONSTRAINT luxora_feedback_user_fk FOREIGN KEY (user_id) REFERENCES "user"("id") ON DELETE CASCADE;
ALTER TABLE luxora_admins
  ADD CONSTRAINT luxora_admins_user_fk FOREIGN KEY (user_id) REFERENCES "user"("id") ON DELETE CASCADE;
