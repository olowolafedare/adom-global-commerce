export const ADOM_SESSION_COOKIE = "adom_session";
export const GOOGLE_STATE_COOKIE = "adom_google_login";
const SESSION_MS = 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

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
  if (setting(env, "NODE_ENV") === "production" && url.protocol !== "https:") {
    throw new Error("Central Auth must use HTTPS in production.");
  }
  return url.toString().replace(/\/+$/, "");
}

export class CentralAuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function upstream(env, path, init = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl(env)}${path}`, init);
  } catch {
    throw new CentralAuthError(502, "Unable to reach Xedruo Central Auth.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new CentralAuthError(response.status, payload.error || "Central Auth request failed.");
  }
  return payload;
}

function applicationHeaders(env) {
  return {
    Authorization: `Bearer ${requiredSetting(env, "XEDRUO_CENTRAL_AUTH_API_KEY")}`,
    "Content-Type": "application/json",
  };
}

export async function centralAuthLogin(env, xedruoId, password, userAgent) {
  const result = await upstream(env, "/v1/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(userAgent ? { "User-Agent": userAgent } : {}),
    },
    body: JSON.stringify({ xedruoId, password }),
  });
  if (result.registrationPending) {
    throw new CentralAuthError(409, "Complete Google linking before signing in.");
  }
  const identity = await upstream(env, "/v1/auth/me", {
    method: "GET",
    headers: { Authorization: `Bearer ${result.tokens.accessToken}` },
  });
  const id = identity.user?.id;
  if (!id || id !== result.user?.id) {
    throw new CentralAuthError(401, "Identity verification failed.");
  }
  return { result, identity: identity.user };
}

export async function centralAuthRegister(env, input) {
  return upstream(env, "/v1/auth/registration", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function centralAuthMe(env, accessToken) {
  return upstream(env, "/v1/auth/me", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function centralAuthGoogleStart(env, callbackUri, state) {
  return upstream(env, "/v1/oauth/google/application/start", {
    method: "POST",
    headers: applicationHeaders(env),
    body: JSON.stringify({
      callbackUri,
      state,
      applicationId: setting(env, "XEDRUO_CENTRAL_AUTH_APPLICATION_ID") || "adom-global-commerce",
      scope: setting(env, "XEDRUO_CENTRAL_AUTH_SCOPE") || "oauth:google:login",
    }),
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
    await upstream(env, "/v1/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    /* Local revocation still completes. */
  }
}

function secret(env) {
  return requiredSetting(env, "ADOM_SESSION_SECRET");
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toBase64Url(bytes) {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return fromBase64(`${normalized}${padding}`);
}

function toHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

async function importHmacKey(env, usages) {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret(env)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

export async function sealState(env, state) {
  const nonce = toBase64Url(randomBytes(12));
  const payload = toBase64Url(encoder.encode(`${state}.${nonce}`));
  const key = await importHmacKey(env, ["sign"]);
  const signature = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(state)),
  );
  return `${payload}.${toBase64Url(signature)}`;
}

export async function openState(env, sealed) {
  if (!sealed) return null;
  const parts = sealed.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;
  let decoded;
  try {
    decoded = decoder.decode(fromBase64Url(payload));
  } catch {
    return null;
  }
  const state = decoded.split(".")[0];
  if (!state || state.length < 32) return null;
  try {
    const key = await importHmacKey(env, ["verify"]);
    const ok = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(state),
    );
    return ok ? state : null;
  } catch {
    return null;
  }
}

async function encryptionKey(env) {
  const encoded = setting(env, "ADOM_SESSION_ENCRYPTION_KEY")?.trim();
  if (encoded) {
    try {
      const raw = fromBase64(encoded);
      if (raw.length === 32) {
        return globalThis.crypto.subtle.importKey(
          "raw",
          raw,
          { name: "AES-GCM" },
          false,
          ["encrypt", "decrypt"],
        );
      }
    } catch {
      /* Fall back to HKDF key derivation from ADOM_SESSION_SECRET. */
    }
  }
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret(env)),
    "HKDF",
    false,
    ["deriveKey"],
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode("adom-central-auth-session"),
      info: encoder.encode("aes-256-gcm-token"),
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptToken(env, value) {
  if (!value) return null;
  const iv = randomBytes(12);
  const key = await encryptionKey(env);
  const encrypted = new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      key,
      encoder.encode(value),
    ),
  );
  const combined = new Uint8Array(iv.length + encrypted.length);
  combined.set(iv, 0);
  combined.set(encrypted, iv.length);
  return toBase64(combined);
}

export async function decryptToken(env, value) {
  if (!value) return null;
  try {
    const data = fromBase64(value);
    if (data.length <= 28) return null;
    const iv = data.subarray(0, 12);
    const ciphertextWithTag = data.subarray(12);
    const key = await encryptionKey(env);
    const decrypted = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      key,
      ciphertextWithTag,
    );
    return decoder.decode(decrypted);
  } catch {
    return null;
  }
}

export async function hashSessionToken(token) {
  const digest = new Uint8Array(
    await globalThis.crypto.subtle.digest("SHA-256", encoder.encode(token)),
  );
  return toHex(digest);
}

export function generateSessionToken() {
  return toBase64Url(randomBytes(32));
}

export function expiresAt() {
  return new Date(Date.now() + SESSION_MS);
}

export function parseCookies(header) {
  const result = {};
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

export function isHttpsRequest(env, requestUrl = "", forwardedProto = "") {
  if (setting(env, "NODE_ENV") === "production") return true;
  if (String(forwardedProto).toLowerCase() === "https") return true;
  if (typeof requestUrl === "string" && requestUrl.startsWith("https://")) return true;
  return false;
}

export function cookieOptions(env, expires, path = "/", secure = false) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${path}`];
  if (secure || setting(env, "NODE_ENV") === "production") parts.push("Secure");
  if (expires) parts.push(`Expires=${expires.toUTCString()}`);
  return parts.join("; ");
}

export function sessionCookieHeader(env, token, expires, secure = false) {
  return `${ADOM_SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(env, expires, "/", secure)}`;
}

export function clearCookieHeader(env, name, path = "/", secure = false) {
  return `${name}=; ${cookieOptions(env, new Date(0), path, secure)}; Max-Age=0`;
}
