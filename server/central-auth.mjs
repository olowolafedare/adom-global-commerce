import { createHmac, createCipheriv, createDecipheriv, randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

export const ADOM_SESSION_COOKIE = "adom_session";
export const GOOGLE_STATE_COOKIE = "adom_google_login";
const SESSION_MS = 24 * 60 * 60 * 1000;

export function setting(env, name) {
  return env?.[name] ?? (typeof process !== "undefined" ? process.env[name] : undefined);
}

function requiredSetting(env, name) {
  const value = setting(env, name)?.trim();
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

function baseUrl(env) {
  const value = requiredSetting(env, "XEDRUO_CENTRAL_AUTH_URL");
  const url = new URL(value);
  if (setting(env, "NODE_ENV") === "production" && url.protocol !== "https:") throw new Error("Central Auth must use HTTPS in production.");
  return url.toString().replace(/\/+$/, "");
}

export class CentralAuthError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function upstream(env, path, init = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl(env)}${path}`, init);
  } catch {
    throw new CentralAuthError(502, "Unable to reach Xedruo Central Auth.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new CentralAuthError(response.status, payload.error || "Central Auth request failed.");
  return payload;
}

function applicationHeaders(env) {
  return { Authorization: `Bearer ${requiredSetting(env, "XEDRUO_CENTRAL_AUTH_API_KEY")}`, "Content-Type": "application/json" };
}

export async function centralAuthLogin(env, xedruoId, password, userAgent) {
  const result = await upstream(env, "/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(userAgent ? { "User-Agent": userAgent } : {}) },
    body: JSON.stringify({ xedruoId, password }),
  });
  if (result.registrationPending) throw new CentralAuthError(409, "Complete Google linking before signing in.");
  const identity = await upstream(env, "/v1/auth/me", {
    method: "GET",
    headers: { Authorization: `Bearer ${result.tokens.accessToken}` },
  });
  const id = identity.user?.id;
  if (!id || id !== result.user?.id) throw new CentralAuthError(401, "Identity verification failed.");
  return { result, identity: identity.user };
}

export async function centralAuthRegister(env, input) {
  return upstream(env, "/v1/auth/registration", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function centralAuthGoogleStart(env, callbackUri, state) {
  return upstream(env, "/v1/oauth/google/application/start", {
    method: "POST",
    headers: applicationHeaders(env),
    body: JSON.stringify({ callbackUri, state }),
  });
}

export async function centralAuthGoogleExchange(env, code) {
  return upstream(env, "/v1/oauth/google/application/exchange", {
    method: "POST",
    headers: applicationHeaders(env),
    body: JSON.stringify({ code }),
  });
}

export async function centralAuthLogout(env, accessToken) {
  if (!accessToken) return;
  try {
    await upstream(env, "/v1/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${accessToken}` } });
  } catch { /* Local revocation still completes. */ }
}

function secret(env) {
  return requiredSetting(env, "ADOM_SESSION_SECRET");
}

function hmac(env, value) {
  return createHmac("sha256", secret(env)).update(value).digest("base64url");
}

export function sealState(env, state) {
  return `${Buffer.from(`${state}.${randomBytes(12).toString("base64url")}`).toString("base64url")}.${hmac(env, state)}`;
}

export function openState(env, sealed) {
  if (!sealed) return null;
  const [payload, signature] = sealed.split(".");
  if (!payload || !signature) return null;
  let decoded;
  try { decoded = Buffer.from(payload, "base64url").toString("utf8"); } catch { return null; }
  const state = decoded.split(".")[0];
  if (!state || state.length < 32) return null;
  const expected = hmac(env, state);
  const a = Buffer.from(signature); const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? state : null;
}

function encryptionKey(env) {
  const encoded = setting(env, "ADOM_SESSION_ENCRYPTION_KEY");
  if (encoded) {
    try {
      const key = Buffer.from(encoded, "base64");
      if (key.length === 32) return key;
    } catch {}
  }
  return scryptSync(secret(env), "adom-central-auth-session", 32);
}

export function encryptToken(env, value) {
  if (!value) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(env), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptToken(env, value) {
  if (!value) return null;
  try {
    const data = Buffer.from(value, "base64");
    const iv = data.subarray(0, 12); const tag = data.subarray(12, 28); const encrypted = data.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(env), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch { return null; }
}

export function hashSessionToken(token) { return createHash("sha256").update(token).digest("hex"); }
export function generateSessionToken() { return randomBytes(32).toString("base64url"); }
export function expiresAt() { return new Date(Date.now() + SESSION_MS); }

export function parseCookies(header) {
  const result = {};
  for (const pair of (header || "").split(";")) {
    const index = pair.indexOf("=");
    if (index > 0) result[pair.slice(0, index).trim()] = decodeURIComponent(pair.slice(index + 1).trim());
  }
  return result;
}

export function cookieOptions(env, expiresAt, path = "/") {
  const secure = setting(env, "NODE_ENV") === "production";
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${path}`];
  if (secure) parts.push("Secure");
  if (expiresAt) parts.push(`Expires=${expiresAt.toUTCString()}`);
  return parts.join("; ");
}

export function sessionCookieHeader(env, token, expires) {
  return `${ADOM_SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(env, expires, "/")}`;
}

export function clearCookieHeader(env, name, path = "/") {
  return `${name}=; ${cookieOptions(env, new Date(0), path)}; Max-Age=0`;
}
