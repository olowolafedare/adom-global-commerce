import {
  encryptToken,
  decryptToken,
} from "../../central-auth.mjs";
import { getSafeAuthReturnTo } from "./safe-return-to.ts";

export const ADOM_REGISTRATION_COOKIE = "adom_registration_continuation";
export const ADOM_REGISTRATION_COOKIE_MAX_AGE = 10 * 60;
export const ADOM_REGISTRATION_COOKIE_PATH = "/api/auth";

type RegistrationCookie = {
  accountId: string;
  centralIdentityId: string;
  continuationToken: string;
  expiresAt: number;
  returnTo: string;
};

export function sealRegistration(
  env: unknown,
  input: Omit<RegistrationCookie, "expiresAt" | "returnTo"> & {
    returnTo?: string;
  },
) {
  const payload = JSON.stringify({
    ...input,
    returnTo: getSafeAuthReturnTo(input.returnTo),
    expiresAt: Date.now() + ADOM_REGISTRATION_COOKIE_MAX_AGE * 1000,
  } satisfies RegistrationCookie);
  return encryptToken(env, payload);
}

export function openRegistration(
  env: unknown,
  value: string | undefined,
): RegistrationCookie | null {
  if (!value) return null;
  let decrypted: string;
  try {
    decrypted = decryptToken(env, value);
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(decrypted) as RegistrationCookie;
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

export function registrationCookieOptions(env: unknown, secure: boolean) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_REGISTRATION_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push(`Max-Age=${ADOM_REGISTRATION_COOKIE_MAX_AGE}`);
  return parts.join("; ");
}

export function clearRegistrationCookieOptions(env: unknown, secure: boolean) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_REGISTRATION_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push("Max-Age=0");
  return parts.join("; ");
}

export function getAdomOrigin(env: unknown) {
  const configured =
    (env as Record<string, string | undefined>)?.ADOM_FRONTEND_ORIGIN ??
    (typeof process !== "undefined" ? process.env.ADOM_FRONTEND_ORIGIN : undefined);
  if (!configured) throw new Error("ADOM_FRONTEND_ORIGIN is not configured.");
  const url = new URL(configured);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("ADOM_FRONTEND_ORIGIN must be an HTTPS origin.");
  }
  return url.origin;
}

export function googleCallbackUrl(env: unknown) {
  return new URL("/api/auth/google/callback", getAdomOrigin(env)).toString();
}
