import {
  encryptToken,
  decryptToken,
  hashSessionToken,
  generateSessionToken,
} from "../../central-auth.mjs";
import { sql } from "../../packages/database/client/index.mjs";

const COOKIE_NAME = "adom_session";

function cookieOptions(env, expiresAt: Date, secure: boolean) {
  const parts = ["HttpOnly", "SameSite=Lax", "Path=/"];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push(`Expires=${expiresAt.toUTCString()}`);
  return parts.join("; ");
}

export type SessionAuthMode = "central_auth" | "local_application_google";

export async function createSession({
  env,
  userId,
  authMode = "central_auth",
  accessToken,
  refreshToken,
  accessTokenExpiresAt,
  expiresAt,
  userAgent,
  ipAddress,
  secure,
}: {
  env: unknown;
  userId: string;
  authMode?: SessionAuthMode;
  accessToken?: string;
  refreshToken?: string;
  accessTokenExpiresAt?: Date;
  expiresAt: Date;
  userAgent?: string | null;
  ipAddress?: string | null;
  secure: boolean;
}) {
  if (expiresAt <= new Date()) {
    throw new Error("Cannot create an already expired session");
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const db = sql(env);

  try {
    await db.query(
      `INSERT INTO sessions (user_id, token_hash, auth_mode, access_token_encrypted, refresh_token_encrypted, access_token_expires_at, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (token_hash) DO NOTHING`,
      [
        userId,
        tokenHash,
        authMode,
        accessToken ? await encryptToken(env, accessToken) : null,
        refreshToken ? await encryptToken(env, refreshToken) : null,
        accessTokenExpiresAt ?? null,
        expiresAt,
        userAgent ?? null,
        ipAddress ?? null,
      ],
    );

    return {
      rawToken,
      sessionExpiresAt: expiresAt,
      cookieHeader: `${COOKIE_NAME}=${encodeURIComponent(rawToken)}; ${cookieOptions(env, expiresAt, secure)}`,
    };
  } finally {
    await db.close();
  }
}

export async function getCurrentSession(env, cookieHeader: string) {
  const cookies = parseCookieHeader(cookieHeader);
  const rawToken = cookies[COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const db = sql(env);
  try {
    const now = new Date();
    const rows = await db.query(
      `SELECT s.id, s.user_id, s.auth_mode, s.access_token_encrypted, s.refresh_token_encrypted, s.access_token_expires_at, s.expires_at, u.email, u.name
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > $2
       LIMIT 1`,
      [tokenHash, now],
    );

    if (!rows.length) return null;

    const row = rows[0];
    await db.query(
      `UPDATE sessions SET last_used_at = $1 WHERE id = $2`,
      [now, row.id],
    );

    const authMode = (row.auth_mode ?? "central_auth") as SessionAuthMode;
    return {
      user: {
        id: row.user_id,
        email: row.email ?? null,
        name: row.name ?? null,
      },
      session: {
        id: row.id,
        authMode,
        accessToken:
          authMode === "central_auth" && row.access_token_encrypted
            ? await decryptToken(env, row.access_token_encrypted)
            : null,
        refreshToken:
          authMode === "central_auth" && row.refresh_token_encrypted
            ? await decryptToken(env, row.refresh_token_encrypted)
            : null,
        accessTokenExpiresAt: row.access_token_expires_at
          ? new Date(row.access_token_expires_at)
          : null,
        expiresAt: new Date(row.expires_at),
      },
    };
  } finally {
    await db.close();
  }
}

export async function revokeSession(env, cookieHeader: string, secure: boolean) {
  const cookies = parseCookieHeader(cookieHeader);
  const rawToken = cookies[COOKIE_NAME];

  const clearCookie = `${COOKIE_NAME}=; ${cookieOptions(env, new Date(0), secure)}; Max-Age=0`;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    const db = sql(env);
    try {
      await db.query(
        `UPDATE sessions SET revoked_at = $1, updated_at = $1 WHERE token_hash = $2 AND revoked_at IS NULL`,
        [new Date(), tokenHash],
      );
    } finally {
      await db.close();
    }
  }

  return clearCookie;
}

function parseCookieHeader(header: string) {
  const result: Record<string, string> = {};
  for (const pair of (header || "").split(";")) {
    const index = pair.indexOf("=");
    if (index > 0) {
      try {
        result[pair.slice(0, index).trim()] = decodeURIComponent(pair.slice(index + 1).trim());
      } catch {
        result[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
      }
    }
  }
  return result;
}
