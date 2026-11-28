import {
  encryptToken,
  decryptToken,
  generateSessionToken,
} from "../../central-auth.mjs";

export const ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE = "adom_application_google_login";
export const ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE = 10 * 60;
export const ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH = "/api/auth/google/login";

export type ApplicationGoogleLoginTransaction = {
  state: string;
  expiresAt: number;
};

export function createApplicationGoogleLoginTransaction(env: unknown) {
  const transaction: ApplicationGoogleLoginTransaction = {
    state: generateSessionToken(),
    expiresAt: Date.now() + ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE * 1000,
  };
  return {
    transaction,
    sealed: encryptToken(env, JSON.stringify(transaction)),
  };
}

export function openApplicationGoogleLoginTransaction(
  env: unknown,
  value: string | undefined,
): ApplicationGoogleLoginTransaction | null {
  if (!value) return null;
  let decrypted: string;
  try {
    decrypted = decryptToken(env, value);
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(decrypted) as ApplicationGoogleLoginTransaction;
    if (
      typeof parsed.state !== "string" ||
      parsed.state.length < 32 ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= Date.now()
    ) return null;
    return { state: parsed.state, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

export function matchesApplicationGoogleLoginState(
  expectedState: string,
  returnedState: string | null,
) {
  if (!returnedState) return false;
  if (expectedState.length !== returnedState.length) return false;
  // Constant-time comparison using subtle timing comparison
  const expected = new TextEncoder().encode(expectedState);
  const returned = new TextEncoder().encode(returnedState);
  let result = 0;
  for (let i = 0; i < expected.length; i++) {
    result |= expected[i] ^ returned[i];
  }
  return result === 0;
}

export function applicationGoogleLoginCookieOptions(env: unknown, secure: boolean) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push(`Max-Age=${ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE}`);
  return parts.join("; ");
}

export function clearApplicationGoogleLoginCookieOptions(env: unknown, secure: boolean) {
  const parts = ["HttpOnly", "SameSite=Lax", `Path=${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH}`];
  if (secure || process.env.NODE_ENV === "production") parts.push("Secure");
  parts.push("Max-Age=0");
  return parts.join("; ");
}
