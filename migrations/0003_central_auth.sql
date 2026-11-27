-- Central Auth identity and local application session support.
-- Central Auth remains the identity/password authority.

ALTER TABLE users ADD COLUMN IF NOT EXISTS central_auth_subject TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_central_auth_subject_idx
  ON users(central_auth_subject) WHERE central_auth_subject IS NOT NULL;
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users DROP COLUMN IF EXISTS password_hash;

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMPTZ;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_agent TEXT;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS ip_address TEXT;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS auth_mode TEXT NOT NULL DEFAULT 'central_auth';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS access_token_encrypted TEXT;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS refresh_token_encrypted TEXT;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS access_token_expires_at TIMESTAMPTZ;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS sessions_active_idx ON sessions(token_hash, expires_at, revoked_at);

CREATE TABLE IF NOT EXISTS adom_admin_permissions (
  identity_id TEXT NOT NULL,
  permission TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(identity_id, permission)
);
CREATE INDEX IF NOT EXISTS adom_admin_permissions_active_idx
  ON adom_admin_permissions(identity_id, is_active);

CREATE TABLE IF NOT EXISTS adom_roles (
  identity_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN (
    'super_administrator','store_administrator','product_manager','inventory_manager','order_manager','customer_support'
  )),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(identity_id, role)
);
CREATE INDEX IF NOT EXISTS adom_roles_active_idx ON adom_roles(identity_id, is_active);
