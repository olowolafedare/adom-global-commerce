import crypto from "node:crypto";
import { promisify } from "node:util";


const scrypt = promisify(crypto.scrypt);

export const SESSION_COOKIE = "adom_session";
export const SESSION_DAYS = 30;
export const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const [scheme, salt, digest] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const derived = await scrypt(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

export function createSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}

/** Tokens are stored hashed, so a database leak cannot be replayed as a session. */
export function hashToken(token, env) {
  const runtime = env ?? (typeof process !== "undefined" ? process.env : undefined) ?? {};
  const pepper = runtime.SESSION_SECRET ?? (runtime.NODE_ENV === "production" || runtime.RUNTIME_TARGET === "cloudflare"
    ? null
    : "adom-local-development");
  if (!pepper) throw new Error("SESSION_SECRET must be configured for deployed authentication.");
  return crypto.createHmac("sha256", pepper).update(token).digest("hex");
}

export function sessionCookieOptions(env) {
  return {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    secure: env?.NODE_ENV === "production" || env?.RUNTIME_TARGET === "cloudflare" || (typeof process !== "undefined" && process.env.NODE_ENV === "production"),
    maxAge: SESSION_MAX_AGE,
  };
}

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name ?? null,
    avatarUrl: row.avatar_url ?? null,
    provider: row.provider ?? "email",
    createdAt: row.created_at,
  };
}

export function normaliseEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}
