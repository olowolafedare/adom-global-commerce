import {
  encryptToken,
  decryptToken,
} from "../../central-auth.mjs";
import { getSafeAuthReturnTo } from "./safe-return-to.ts";

export const ADOM_REGISTRATION_COOKIE = "adom_registration_continuation";
export const ADOM_REGISTRATION_COOKIE_MAX_AGE = 10 * 60;
export const ADOM_REGISTRATION_COOKIE_PATH = "/api/auth";

export async function sealRegistration(env, input) {
  const payload = JSON.stringify({
    ...input,
    returnTo: getSafeAuthReturnTo(input.returnTo),
    expiresAt: Date.now() + ADOM_REGISTRATION_COOKIE_MAX_AGE * 1000,
  });
  return await encryptToken(env, payload);
}

export async function openRegistration(env, value) {
  if (!value) return null;
  let decrypted;
  try {
    decrypted = await decryptToken(env, value);
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(decrypted);
    if (
      typeof parsed.accountId !== "string" ||
      typeof parsed.centralIdentityId !== "string" ||
      typeof parsed.continuationToken !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= Date.now()
    ) return null;
    return {
      ...parsed,
      returnTo: getSafeAuthReturnTo(parsed.returnTo),
    };
  } catch {
    return null;
  }
}

export function registrationCookieOptions(env, secure) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_REGISTRATION_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push(`Max-Age=${ADOM_REGISTRATION_COOKIE_MAX_AGE}`);
  return parts.join("; ");
}

export function clearRegistrationCookieOptions(env, secure) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_REGISTRATION_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push("Max-Age=0");
  return parts.join("; ");
}

export function getAdomOrigin(env) {
  const configured =
    env?.ADOM_APP_ORIGIN ??
    env?.ADOM_FRONTEND_ORIGIN ??
    env?.ADOM_BACKEND_ORIGIN ??
    (typeof process !== "undefined"
      ? process.env.ADOM_APP_ORIGIN ??
        process.env.ADOM_FRONTEND_ORIGIN ??
        process.env.ADOM_BACKEND_ORIGIN
      : undefined);
  if (!configured) throw new Error("ADOM_APP_ORIGIN is not configured.");
  const url = new URL(configured);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("ADOM_APP_ORIGIN must be an HTTPS origin.");
  }
  return url.origin;
}

export function googleCallbackUrl(env) {
  return new URL("/api/auth/google/callback", getAdomOrigin(env)).toString();
}
